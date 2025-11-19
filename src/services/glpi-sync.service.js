import { glpi } from "@/lib/glpi";
import { executeTicketAction } from "./supabase.service";
import { createClient } from "@supabase/supabase-js";

// Create Supabase client with service role for server-side operations
const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

/**
 * GLPI Sync Service
 *
 * Handles synchronization of tickets between GLPI and Supabase.
 * Can be used for:
 * - Polling for updates
 * - Scheduled syncs
 * - Manual syncs
 */
class GLPISyncService {
  constructor() {
    this.isRunning = false;
    this.lastSyncTime = null;
    this.syncInterval = null;
  }

  /**
   * Sync a specific ticket from GLPI to Supabase
   */
  async syncTicket(ticketId) {
    try {
      console.log(`🔄 Syncing ticket ${ticketId} from GLPI...`);

      // Fetch ticket from GLPI
      const glpiTicket = await glpi.getTicket(ticketId);

      if (!glpiTicket) {
        throw new Error(`Ticket ${ticketId} not found in GLPI`);
      }

      // Sync to Supabase
      const result = await executeTicketAction("update", {
        id: ticketId,
        ...glpiTicket,
      });

      console.log(`✅ Ticket ${ticketId} synced successfully`);
      return { success: true, ticket_id: ticketId, data: result };
    } catch (error) {
      console.error(`❌ Failed to sync ticket ${ticketId}:`, error);
      throw error;
    }
  }

  /**
   * Sync multiple tickets
   */
  async syncTickets(ticketIds = [], options = {}) {
    const { limit = 100, since = null } = options;
    const results = { synced: [], failed: [] };

    try {
      // If no ticket IDs provided, get from Supabase
      if (ticketIds.length === 0) {
        let query = supabase
          .from("ticket_details")
          .select("id, updated_at")
          .order("updated_at", { ascending: false })
          .limit(limit);

        if (since) {
          query = query.gte("updated_at", since);
        }

        const { data: localTickets, error } = await query;
        if (error) throw error;

        ticketIds = (localTickets || []).map((t) => t.id);
      }

      // Sync each ticket
      for (const ticketId of ticketIds) {
        try {
          const result = await this.syncTicket(ticketId);
          results.synced.push(result);
        } catch (error) {
          results.failed.push({
            ticket_id: ticketId,
            error: error.message,
          });
        }
      }

      return results;
    } catch (error) {
      console.error("💥 Batch sync error:", error);
      throw error;
    }
  }

  /**
   * Sync tickets that have been updated in GLPI
   * Compares updated_at timestamps
   */
  async syncUpdatedTickets(sinceMinutes = 60) {
    try {
      const since = new Date();
      since.setMinutes(since.getMinutes() - sinceMinutes);
      const sinceISO = since.toISOString();

      console.log(`🔄 Syncing tickets updated since ${sinceISO}...`);

      // Get tickets from Supabase
      const { data: localTickets, error } = await supabase
        .from("ticket_details")
        .select("id, updated_at")
        .gte("updated_at", sinceISO)
        .order("updated_at", { ascending: false });

      if (error) throw error;

      if (!localTickets || localTickets.length === 0) {
        console.log("✅ No tickets to sync");
        return { synced: [], failed: [] };
      }

      // Sync each ticket
      const results = await this.syncTickets(
        localTickets.map((t) => t.id),
        { limit: localTickets.length }
      );

      this.lastSyncTime = new Date();
      return results;
    } catch (error) {
      console.error("💥 Sync updated tickets error:", error);
      throw error;
    }
  }

  /**
   * Start automatic polling for updates
   */
  startPolling(intervalMinutes = 5) {
    if (this.isRunning) {
      console.warn("⚠️ Sync polling already running");
      return;
    }

    console.log(
      `🚀 Starting GLPI sync polling (every ${intervalMinutes} minutes)`
    );
    this.isRunning = true;

    // Initial sync
    this.syncUpdatedTickets(intervalMinutes * 2).catch((error) => {
      console.error("Initial sync error:", error);
    });

    // Set up interval
    this.syncInterval = setInterval(() => {
      this.syncUpdatedTickets(intervalMinutes * 2).catch((error) => {
        console.error("Polling sync error:", error);
      });
    }, intervalMinutes * 60 * 1000);
  }

  /**
   * Stop automatic polling
   */
  stopPolling() {
    if (this.syncInterval) {
      clearInterval(this.syncInterval);
      this.syncInterval = null;
      this.isRunning = false;
      console.log("🛑 GLPI sync polling stopped");
    }
  }

  /**
   * Get sync status
   */
  getStatus() {
    return {
      isRunning: this.isRunning,
      lastSyncTime: this.lastSyncTime,
      hasInterval: this.syncInterval !== null,
    };
  }
}

export const glpiSyncService = new GLPISyncService();
