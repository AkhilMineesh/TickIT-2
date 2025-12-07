import { glpiPollingService } from "./glpi-polling.service.js";
import { glpi } from "../lib/glpi.js";
import { createClient } from "@supabase/supabase-js";

// Lazy initialization of Supabase client
let supabase = null;
function getSupabaseClient() {
  if (!supabase) {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!url || !key) {
      throw new Error(
        "Supabase environment variables not configured. Required: NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY"
      );
    }
    supabase = createClient(url, key);
  }
  return supabase;
}

/**
 * GLPI Poller Service
 * 
 * Continuously polls GLPI for new tickets every minute, similar to the email listener.
 * This service runs in the background and syncs new tickets from GLPI to Supabase.
 * 
 * Features:
 * - Polls GLPI every minute for new tickets
 * - Tracks last polled ticket ID to detect new tickets
 * - Syncs only new tickets (not updates)
 * - Can be started/stopped via API
 * - Prevents duplicate processing
 */
class GLPIPollerService {
  constructor() {
    this.isRunning = false;
    this.pollInterval = null;
    this.lastPolledTicketId = null;
    this.processedTicketIds = new Set(); // Track processed tickets in current session
    this.pollIntervalMs = 60 * 1000; // 1 minute in milliseconds
  }

  /**
   * Start polling GLPI for new tickets
   */
  start() {
    if (this.isRunning) {
      console.log("⚠️ GLPI poller already running");
      return;
    }

    console.log("🚀 Starting GLPI poller (every 1 minute)...");
    this.isRunning = true;

    // Initialize last polled ticket ID from database
    this.initializeLastPolledId();

    // Initial check
    this.checkNewTickets().catch((error) => {
      console.error("Initial GLPI poll error:", error);
    });

    // Set up interval to poll every minute
    this.pollInterval = setInterval(() => {
      this.checkNewTickets().catch((error) => {
        console.error("GLPI poll error:", error);
      });
    }, this.pollIntervalMs);

    console.log("✅ GLPI poller started (1 minute intervals)");
  }

  /**
   * Stop polling
   */
  stop() {
    if (this.pollInterval) {
      clearInterval(this.pollInterval);
      this.pollInterval = null;
    }
    this.isRunning = false;
    console.log("🛑 GLPI poller stopped");
  }

  /**
   * Initialize last polled ticket ID from database
   * Gets the highest ticket ID from Supabase to start polling from there
   */
  async initializeLastPolledId() {
    try {
      const { data, error } = await getSupabaseClient()
        .from("ticket_details")
        .select("id")
        .order("id", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (error && error.code !== "PGRST116") {
        console.warn("⚠️ Could not get last ticket ID:", error.message);
        return;
      }

      if (data?.id) {
        this.lastPolledTicketId = data.id;
        console.log(
          `📊 Initialized last polled ticket ID: ${this.lastPolledTicketId}`
        );
      } else {
        console.log("📊 No existing tickets found, will sync all new tickets");
      }
    } catch (error) {
      console.warn("⚠️ Error initializing last polled ID:", error.message);
    }
  }

  /**
   * Check GLPI for new tickets
   * Fetches tickets with ID greater than lastPolledTicketId
   */
  async checkNewTickets() {
    try {
      console.log("🔍 Checking GLPI for new tickets...");

      // Build search criteria for new tickets
      // Get tickets created/updated in the last 5 minutes (to catch new tickets)
      const minutesAgo = 5;
      const sinceDate = new Date();
      sinceDate.setMinutes(sinceDate.getMinutes() - minutesAgo);
      const unixTimestamp = Math.floor(sinceDate.getTime() / 1000);

      // GLPI uses field IDs: 19 = date_mod, 15 = date_creation, 2 = id
      // Use OR logic to catch both newly created and recently modified tickets
      const criteriaArray = [
        {
          link: "OR",
          criteria: [
            {
              field: 19, // date_mod
              searchtype: "morethan",
              value: unixTimestamp - 1,
            },
            {
              field: 15, // date_creation
              searchtype: "morethan",
              value: unixTimestamp - 1,
            },
          ],
        },
      ];

      // If we have a last polled ID, add ID filter to ensure we only get newer tickets
      if (this.lastPolledTicketId) {
        criteriaArray.push({
          field: 2, // id field
          searchtype: "morethan",
          value: this.lastPolledTicketId,
        });
      }

      // Build search parameters for GLPI API
      const searchParams = {
        criteria: JSON.stringify(criteriaArray),
        range: "0-100", // Get up to 100 tickets per poll
        sort: 2, // Sort by ID
        order: "DESC",
      };

      // Search for tickets in GLPI
      const glpiResponse = await glpi.searchTickets(searchParams);

      // GLPI search API returns: { data: [...], totalcount: N }
      // Each ticket in data array has field IDs as keys (e.g., '2' = id, '1' = name)
      let glpiTickets = [];
      if (glpiResponse?.data && Array.isArray(glpiResponse.data)) {
        glpiTickets = glpiResponse.data;
      } else if (Array.isArray(glpiResponse)) {
        glpiTickets = glpiResponse;
      } else {
        console.warn("⚠️ Unexpected GLPI response format:", glpiResponse);
        return { synced: [], failed: [] };
      }

      if (glpiTickets.length === 0) {
        console.log("✅ No new tickets found in GLPI");
        return { synced: [], failed: [] };
      }

      console.log(`📦 Found ${glpiTickets.length} potential new tickets in GLPI`);

      // Filter out already processed tickets and sync new ones
      const newTickets = glpiTickets.filter((ticket) => {
        // GLPI search returns tickets with field IDs as keys
        // Field ID '2' is typically the ticket ID
        const ticketId = ticket['2'] || ticket.id || ticket[0]?.id;
        if (!ticketId) return false;
        
        // Convert to number for comparison
        const ticketIdNum = parseInt(ticketId, 10);
        if (isNaN(ticketIdNum)) return false;

        // Skip if already processed in this session
        if (this.processedTicketIds.has(ticketId)) {
          return false;
        }

        // Skip if older than last polled ID (shouldn't happen with filter, but safety check)
        if (this.lastPolledTicketId && ticketIdNum <= this.lastPolledTicketId) {
          return false;
        }

        return true;
      });

      if (newTickets.length === 0) {
        console.log("✅ No new unprocessed tickets found");
        return { synced: [], failed: [] };
      }

      console.log(`🔄 Syncing ${newTickets.length} new tickets...`);

      const results = { synced: [], failed: [] };
      let highestId = this.lastPolledTicketId || 0;

      // Sync each new ticket
      for (const glpiTicket of newTickets) {
        try {
          // GLPI search returns tickets with field IDs as keys
          // We need to fetch full ticket details using the ticket ID
          const ticketId = parseInt(glpiTicket['2'] || glpiTicket.id, 10);
          
          if (isNaN(ticketId)) {
            console.warn("⚠️ Skipping ticket without valid ID");
            continue;
          }

          if (!ticketId) {
            console.warn("⚠️ Skipping ticket without ID");
            continue;
          }

          // Check if ticket already exists in Supabase
          const { data: existingTicket } = await getSupabaseClient()
            .from("ticket_details")
            .select("id")
            .eq("id", ticketId)
            .maybeSingle();

          if (existingTicket) {
            console.log(`⏭️ Ticket ${ticketId} already exists in Supabase, skipping`);
            this.processedTicketIds.add(ticketId);
            if (ticketId > highestId) {
              highestId = ticketId;
            }
            continue;
          }

          // Fetch full ticket details from GLPI (search API returns limited fields)
          const fullTicket = await glpi.getTicket(ticketId);
          
          if (!fullTicket) {
            console.warn(`⚠️ Could not fetch full details for ticket ${ticketId}`);
            continue;
          }

          // Sync the new ticket using the existing polling service
          const syncResult = await glpiPollingService.syncSingleTicket(fullTicket);

          if (syncResult.success) {
            results.synced.push({
              ticket_id: ticketId,
              ...syncResult,
            });
            this.processedTicketIds.add(ticketId);
            console.log(`✅ Synced new ticket ${ticketId}`);
          } else {
            results.failed.push({
              ticket_id: ticketId,
              error: syncResult.error || "Unknown error",
            });
            console.error(`❌ Failed to sync ticket ${ticketId}:`, syncResult.error);
          }

          // Update highest ID
          if (ticketId > highestId) {
            highestId = ticketId;
          }
        } catch (error) {
          const ticketId =
            parseInt(glpiTicket['2'] || glpiTicket.id, 10) || "unknown";
          results.failed.push({
            ticket_id: ticketId,
            error: error.message,
          });
          console.error(`❌ Error syncing ticket ${ticketId}:`, error);
        }
      }

      // Update last polled ticket ID
      if (highestId > (this.lastPolledTicketId || 0)) {
        this.lastPolledTicketId = highestId;
        console.log(`📊 Updated last polled ticket ID: ${this.lastPolledTicketId}`);
      }

      // Clean up processed IDs set if it gets too large (keep last 1000)
      if (this.processedTicketIds.size > 1000) {
        const idsArray = Array.from(this.processedTicketIds);
        this.processedTicketIds = new Set(idsArray.slice(-500));
      }

      console.log(
        `✅ GLPI poll complete: ${results.synced.length} synced, ${results.failed.length} failed`
      );

      return results;
    } catch (error) {
      console.error("💥 Error checking for new GLPI tickets:", error);
      return { synced: [], failed: [], error: error.message };
    }
  }


  /**
   * Get poller status
   */
  getStatus() {
    return {
      isRunning: this.isRunning,
      lastPolledTicketId: this.lastPolledTicketId,
      processedCount: this.processedTicketIds.size,
      pollIntervalMs: this.pollIntervalMs,
    };
  }
}

// Export singleton instance
export const glpiPoller = new GLPIPollerService();

