import { glpi } from "../lib/glpi.js";
import { createClient } from "@supabase/supabase-js";

// Lazy initialization of Supabase client
let supabase = null;
function getSupabaseClient() {
  if (!supabase) {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!url || !key) {
      throw new Error("Supabase environment variables not configured. Required: NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY");
    }
    supabase = createClient(url, key);
  }
  return supabase;
}

/**
 * GLPI Polling Service
 * 
 * Polls GLPI REST API and syncs ticket data to Supabase.
 * Handles:
 * - Authentication with GLPI API
 * - Fetching new/updated tickets using date_mod filter
 * - Pagination handling
 * - Data normalization and mapping
 * - Upsert operations to Supabase
 * - Last sync time tracking
 * - Comprehensive logging and error handling
 */
class GLPIPollingService {
  constructor() {
    this.lastSyncTime = null;
    this.syncConfigTable = "sync_config"; // Table to store last sync time
    this.syncConfigKey = "glpi_last_sync";
  }

  /**
   * Get or initialize last sync time from Supabase
   * Falls back to environment variable or default (last 1 hour)
   * 
   * Note: If sync_config table doesn't exist, run the migration:
   * src/migrations/create_sync_config_table.sql
   */
  async getLastSyncTime() {
    try {
      // Try to get from Supabase config table
      const { data, error } = await getSupabaseClient()
        .from(this.syncConfigTable)
        .select("value")
        .eq("key", this.syncConfigKey)
        .maybeSingle();

      if (!error && data?.value) {
        this.lastSyncTime = new Date(data.value);
        console.log(`📅 Last sync time from DB: ${this.lastSyncTime.toISOString()}`);
        return this.lastSyncTime;
      }

      // If table doesn't exist, log warning but continue
      if (error && error.code === "42P01") {
        console.warn(
          `⚠️ sync_config table not found. Run migration: src/migrations/create_sync_config_table.sql`
        );
      }

      // Fallback: Check environment variable
      if (process.env.GLPI_LAST_SYNC) {
        this.lastSyncTime = new Date(process.env.GLPI_LAST_SYNC);
        console.log(`📅 Last sync time from env: ${this.lastSyncTime.toISOString()}`);
        return this.lastSyncTime;
      }

      // Default: Last 1 hour (for initial sync)
      const defaultTime = new Date();
      defaultTime.setHours(defaultTime.getHours() - 1);
      this.lastSyncTime = defaultTime;
      console.log(`📅 Using default sync time (last hour): ${this.lastSyncTime.toISOString()}`);
      return this.lastSyncTime;
    } catch (error) {
      console.warn("⚠️ Could not retrieve last sync time, using default:", error.message);
      const defaultTime = new Date();
      defaultTime.setHours(defaultTime.getHours() - 1);
      this.lastSyncTime = defaultTime;
      return this.lastSyncTime;
    }
  }

  /**
   * Update last sync time in Supabase
   */
  async updateLastSyncTime(timestamp = new Date()) {
    try {
      // Upsert sync config
      const { error } = await getSupabaseClient()
        .from(this.syncConfigTable)
        .upsert(
          {
            key: this.syncConfigKey,
            value: timestamp.toISOString(),
            updated_at: new Date().toISOString(),
          },
          { onConflict: "key" }
        );

      if (error) {
        console.warn("⚠️ Could not update last sync time in DB:", error.message);
        // Fallback: Could set environment variable or use file-based storage
      } else {
        this.lastSyncTime = timestamp;
        console.log(`✅ Updated last sync time: ${timestamp.toISOString()}`);
      }
    } catch (error) {
      console.warn("⚠️ Error updating last sync time:", error.message);
    }
  }

  /**
   * Normalize GLPI ticket data to Supabase schema
   * Maps GLPI API response structure to ticket_details table format
   * 
   * IMPORTANT: Adjust field mappings based on your actual GLPI API response structure.
   * GLPI API field names may vary by version. Check your GLPI API documentation.
   */
  normalizeGLPITicket(glpiTicket) {
    // GLPI API returns tickets in different formats depending on endpoint
    // Handle both single ticket and search result formats
    
    // Extract ticket data (GLPI search returns array with ticket objects)
    const ticket = Array.isArray(glpiTicket) ? glpiTicket[0] : glpiTicket;
    
    if (!ticket || !ticket.id) {
      throw new Error("Invalid GLPI ticket data: missing id");
    }

    // Map GLPI fields to Supabase schema
    // NOTE: Adjust these mappings based on your actual GLPI API response structure
    // Common GLPI field variations:
    // - date_mod / date_creation (timestamps)
    // - _users_id_requester / _users_requester_id (requester user)
    // - _groups_id_assign / _groups_assign_id (assigned group)
    // - itilcategories_id / itilcategory_id (category)
    
    // Decode HTML entities and strip HTML tags from content and name
    const rawContent = ticket.content || ticket.description || "";
    const rawName = ticket.name || ticket.title || "";
    const decodedContent = this.decodeHtmlEntities(rawContent);
    const decodedName = this.decodeHtmlEntities(rawName);
    const cleanContent = this.stripHtmlTags(decodedContent);
    const cleanName = this.stripHtmlTags(decodedName);
    
    // Group assignments (GLPI uses various field name formats)
    // Check multiple possible field names GLPI might use
    const groupsAssignId = 
      ticket._groups_id_assign || 
      ticket._groups_assign_id || 
      ticket.groups_id_assign || 
      ticket.groups_assign_id ||
      ticket._groups_id_tech_assign ||
      ticket.groups_id_tech_assign ||
      null;
    
    // Log group assignment for debugging
    if (groupsAssignId && groupsAssignId !== 0) {
      console.log(`📋 Ticket ${ticket.id} group assignment found:`, {
        group_id: groupsAssignId,
        available_fields: Object.keys(ticket).filter(k => k.toLowerCase().includes('group')),
      });
    } else {
      // Log all ticket fields to help debug group assignment
      console.log(`🔍 Ticket ${ticket.id} - No group assignment found. Available fields:`, {
        all_fields: Object.keys(ticket),
        group_related_fields: Object.keys(ticket).filter(k => k.toLowerCase().includes('group')),
        sample_values: Object.entries(ticket).slice(0, 10).map(([k, v]) => ({ [k]: typeof v === 'object' ? 'object' : v })),
      });
    }
    
    const normalized = {
      id: ticket.id,
      name: cleanName,
      content: cleanContent,
      
      // Status fields
      status_id: ticket.status || ticket.status_id,
      
      // Request type - Always set to GLPI (8) for tickets polled from GLPI
      // GLPI Website = 8 (see REQUESTTYPE_LABELS in supabase.service.js)
      requesttypes_id: 8,
      
      // Priority/Urgency/Impact
      urgency_id: ticket.urgency || ticket.urgency_id,
      impact_id: ticket.impact || ticket.impact_id,
      priority_id: ticket.priority || ticket.priority_id,
      
      // Category (use 0 as default if not set, as database may require NOT NULL)
      itilcategory_id: ticket.itilcategories_id || ticket.itilcategory_id || 0,
      
      // User assignments (GLPI uses various field name formats)
      _users_requester_id: 
        ticket._users_id_requester || 
        ticket._users_requester_id || 
        ticket.users_id_recipient ||
        ticket.users_id_requester,
      
      // Group assignments (use 0 as default if not set, as database requires NOT NULL)
      _groups_assign_id: groupsAssignId || 0,
      
      // Type
      type_id: ticket.type || ticket.type_id,
      
      // Timestamps (GLPI uses Unix timestamps or ISO strings)
      // Convert to ISO string if needed
      created_at: this.parseGLPITimestamp(ticket.date_creation || ticket.date),
      updated_at: this.parseGLPITimestamp(ticket.date_mod || ticket.date_creation) || new Date().toISOString(),
    };

    // Don't remove null values - some fields may be required by database
    // Just remove undefined values
    return Object.fromEntries(
      Object.entries(normalized).filter(([_, value]) => value !== undefined)
    );
  }

  /**
   * Parse GLPI timestamp to ISO string
   * Handles both Unix timestamps and ISO date strings
   */
  parseGLPITimestamp(timestamp) {
    if (!timestamp) return null;
    
    // If it's already an ISO string, return as-is
    if (typeof timestamp === "string" && timestamp.includes("T")) {
      return timestamp;
    }
    
    // If it's a Unix timestamp (number or string number)
    const unixTime = typeof timestamp === "number" ? timestamp : parseInt(timestamp, 10);
    if (!isNaN(unixTime) && unixTime > 0) {
      return new Date(unixTime * 1000).toISOString();
    }
    
    return null;
  }

  /**
   * Decode HTML entities in text
   * GLPI returns HTML-encoded content (e.g., &#60; for <, &#62; for >)
   */
  decodeHtmlEntities(text) {
    if (!text || typeof text !== "string") {
      return text || "";
    }

    // Common HTML entity mappings
    const entityMap = {
      "&#60;": "<",
      "&#62;": ">",
      "&#38;": "&",
      "&#34;": '"',
      "&#39;": "'",
      "&#160;": " ",
      "&lt;": "<",
      "&gt;": ">",
      "&amp;": "&",
      "&quot;": '"',
      "&apos;": "'",
      "&nbsp;": " ",
    };

    // Replace numeric HTML entities (&#60;, &#62;, etc.)
    let decoded = text.replace(/&#(\d+);/g, (match, dec) => {
      return String.fromCharCode(parseInt(dec, 10));
    });

    // Replace named HTML entities
    Object.entries(entityMap).forEach(([entity, char]) => {
      decoded = decoded.replace(new RegExp(entity, "g"), char);
    });

    return decoded;
  }

  /**
   * Strip HTML tags from text, keeping only the text content
   * Converts HTML like "<p>This is a test</p>" to "This is a test"
   */
  stripHtmlTags(text) {
    if (!text || typeof text !== "string") {
      return text || "";
    }

    // Remove HTML tags using regex
    // This regex matches < followed by any characters until >
    let stripped = text.replace(/<[^>]*>/g, "");

    // Decode common HTML entities that might remain
    stripped = stripped
      .replace(/&nbsp;/g, " ")
      .replace(/&amp;/g, "&")
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'");

    // Clean up extra whitespace
    stripped = stripped.replace(/\s+/g, " ").trim();

    return stripped;
  }

  /**
   * Fetch tickets from GLPI API with pagination support
   * Uses date_mod filter to get tickets updated since last sync
   * 
   * GLPI Search API format:
   * - criteria: JSON array of search criteria
   * - range: "start-end" format for pagination
   * - sort: field ID to sort by
   * - order: "ASC" or "DESC"
   * 
   * Note: GLPI search returns tickets with field IDs as keys (e.g., '1' = name, '2' = id, '19' = date_mod)
   * We need to fetch full ticket details for each ticket to get proper field names
   */
  async fetchTicketsFromGLPI(sinceDate, options = {}) {
    const { limit = 100, start = 0 } = options;

    try {
      console.log(`🔍 Fetching tickets from GLPI since ${sinceDate.toISOString()}...`);

      // GLPI search API criteria
      // NOTE: GLPI's date_mod search with "morethan" may not work reliably
      // We'll fetch tickets without date filter and filter in code as fallback
      const unixTimestamp = Math.floor(sinceDate.getTime() / 1000);
      
      // Try with date filter first
      const searchCriteria = [
        {
          field: 19, // date_mod field ID
          searchtype: "morethan", // Use "morethan" (exclusive) - tickets modified AFTER timestamp
          // Note: "morethan" means > (greater than), not >=
          // Subtract 1 second to make it more inclusive and catch tickets modified at the exact timestamp
          value: unixTimestamp - 1,
        },
      ];

      // Build search parameters for GLPI API
      // GLPI search endpoint expects criteria as JSON string in URL params
      let searchParams = {
        criteria: JSON.stringify(searchCriteria),
        range: `${start}-${start + limit - 1}`, // GLPI uses range format: "start-end"
        sort: 19, // Sort by date_mod
        order: "DESC", // Most recent first
      };

      console.log(`📡 GLPI API Request:`, {
        range: searchParams.range,
        since: sinceDate.toISOString(),
        unixTimestamp,
      });

      // Call GLPI search API
      let response = await glpi.searchTickets(searchParams);

      // Handle null/empty responses - if date filter returns empty, try without filter
      if (!response || (response.data && response.data.length === 0)) {
        console.log("⚠️ Date filter returned no results, trying without date filter...");
        
        // Fallback: Fetch tickets without date filter and filter in code
        const fallbackParams = {
          range: `${start}-${start + limit - 1}`,
          sort: 19,
          order: "DESC",
        };
        
        response = await glpi.searchTickets(fallbackParams);
        
        if (response && response.data && response.data.length > 0) {
          console.log(`📦 Fetched ${response.data.length} tickets without date filter, filtering in code...`);
          
          // Filter tickets by date_mod in code
          // GLPI returns date_mod as "YYYY-MM-DD HH:MM:SS" format
          const filteredTickets = response.data.filter(ticket => {
            const dateModStr = ticket['19'] || ticket.date_mod;
            if (!dateModStr) return false;
            
            // Parse GLPI date format "YYYY-MM-DD HH:MM:SS" (assumes UTC or server timezone)
            // Convert to Date object for comparison
            const ticketDate = new Date(dateModStr.replace(' ', 'T') + 'Z'); // Add Z for UTC
            
            // Check if ticket was modified after sinceDate
            return ticketDate > sinceDate;
          });
          
          // Replace response data with filtered results
          response = {
            ...response,
            data: filteredTickets,
            count: filteredTickets.length,
            totalcount: filteredTickets.length, // Approximate
          };
          
          console.log(`✅ Filtered to ${filteredTickets.length} tickets matching date criteria`);
        }
      }

      // Handle null/empty responses after fallback
      if (!response) {
        console.log("ℹ️ No tickets found matching criteria");
        return {
          tickets: [],
          hasMore: false,
          totalCount: 0,
          nextStart: null,
        };
      }

      // GLPI search API returns data in different formats depending on version
      // Handle various response structures
      let ticketData = [];
      let totalCount = 0;

      if (Array.isArray(response)) {
        // Direct array response
        ticketData = response;
        totalCount = response.length;
      } else if (response.data && Array.isArray(response.data)) {
        ticketData = response.data;
        totalCount = response.totalcount || response.count || response.data.length;
      } else if (response[0] && Array.isArray(response[0])) {
        // GLPI can return nested array: [[tickets...], totalcount]
        ticketData = response[0];
        totalCount = response[1] || response[0].length;
      } else if (typeof response === 'object' && response.length !== undefined) {
        // Array-like object
        ticketData = Array.from(response);
        totalCount = ticketData.length;
      } else {
        console.warn("⚠️ Unexpected GLPI response format:", typeof response);
        console.warn("Response structure:", Object.keys(response || {}));
        ticketData = [];
      }

      console.log(`📦 Received ${ticketData.length} tickets from GLPI (total available: ${totalCount})`);

      // GLPI search returns tickets with field IDs as keys (e.g., '1', '2', '19')
      // We need to extract ticket IDs and fetch full details
      // Field '2' is typically the ticket ID in GLPI search results
      const ticketIds = ticketData
        .map(ticket => {
          // Handle both formats: field ID keys or named fields
          return ticket['2'] || ticket.id || ticket[0]?.id;
        })
        .filter(id => id != null);

      console.log(`🔄 Fetching full details for ${ticketIds.length} tickets...`);

      // Fetch full ticket details for each ticket ID
      // This gives us proper field names instead of field IDs
      const fullTickets = [];
      for (const ticketId of ticketIds) {
        try {
          const fullTicket = await glpi.getTicket(ticketId);
          fullTickets.push(fullTicket);
        } catch (error) {
          console.warn(`⚠️ Failed to fetch full details for ticket ${ticketId}:`, error.message);
          // Fall back to search result if available
          const searchTicket = ticketData.find(t => (t['2'] || t.id) === ticketId);
          if (searchTicket) {
            fullTickets.push(searchTicket);
          }
        }
      }

      // Determine if there are more results
      const hasMore = ticketData.length === limit && (start + limit < totalCount);

      return {
        tickets: fullTickets,
        hasMore,
        totalCount,
        nextStart: hasMore ? start + limit : null,
      };
    } catch (error) {
      console.error("❌ Error fetching tickets from GLPI:", error);
      console.error("Error details:", {
        message: error.message,
        stack: error.stack,
      });
      throw error;
    }
  }

  /**
   * Fetch group assignment for a ticket from GLPI
   * GLPI stores group assignments in a separate relationship table
   */
  async fetchTicketGroupAssignment(ticketId) {
    try {
      // Fetch group assignments from GLPI Group_Ticket endpoint
      const groupResponse = await glpi.request(`/Ticket/${ticketId}/Group_Ticket`);
      
      if (!groupResponse) {
        return null;
      }

      // GLPI can return array or object
      const groups = Array.isArray(groupResponse) ? groupResponse : (groupResponse.data || [groupResponse]);
      
      // Find the assigned group (type = 2 means assigned, type = 1 means observer)
      const assignedGroup = groups.find(g => g.type === 2 || g.groups_id);
      
      if (assignedGroup) {
        const groupId = assignedGroup.groups_id || assignedGroup.id;
        console.log(`📋 Found group assignment for ticket ${ticketId}:`, {
          group_id: groupId,
          type: assignedGroup.type,
        });
        return groupId;
      }
      
      return null;
    } catch (error) {
      console.warn(`⚠️ Failed to fetch group assignment for ticket ${ticketId}:`, error.message);
      return null;
    }
  }

  /**
   * Sync a single ticket from GLPI to Supabase
   * Uses upsert to insert or update based on ticket ID
   */
  async syncSingleTicket(glpiTicket) {
    try {
      const normalized = this.normalizeGLPITicket(glpiTicket);
      
      if (!normalized.id) {
        throw new Error("Ticket ID is required for sync");
      }

      // If group assignment is 0 or missing, try to fetch it from GLPI Group_Ticket endpoint
      if (!normalized._groups_assign_id || normalized._groups_assign_id === 0) {
        console.log(`🔍 Group assignment missing for ticket ${normalized.id}, fetching from GLPI...`);
        const groupId = await this.fetchTicketGroupAssignment(normalized.id);
        if (groupId) {
          normalized._groups_assign_id = groupId;
          console.log(`✅ Updated group assignment for ticket ${normalized.id}: ${groupId}`);
        }
      }

      // Ensure all required fields have values (especially labels)
      // Import the mapping function from supabase service
      const { mapTicketFieldLabels } = await import("./supabase.service.js");
      
      // Generate labels if missing
      const labels = mapTicketFieldLabels({
        status: normalized.status_id,
        requesttypes_id: normalized.requesttypes_id,
        urgency: normalized.urgency_id,
        impact: normalized.impact_id,
        priority: normalized.priority_id,
        itilcategories_id: normalized.itilcategory_id,
        _groups_id_assign: normalized._groups_assign_id,
        type: normalized.type_id,
      });

      // Merge labels into normalized data, only if not already present
      // Ensure all required fields have non-null values
      // Provide defaults for fields that might be null but are required by database
      const finalData = {
        ...normalized,
        status_label: normalized.status_label || labels.status_label || "Unknown",
        requesttypes_label: normalized.requesttypes_label || labels.requesttypes_label || "Unknown",
        urgency_label: normalized.urgency_label || labels.urgency_label || "Unknown",
        impact_label: normalized.impact_label || labels.impact_label || "Unknown",
        priority_label: normalized.priority_label || labels.priority_label || "Unknown",
        itilcategory_label: normalized.itilcategory_label || labels.itilcategory_label || "Uncategorized",
        _users_requester_label: normalized._users_requester_label || normalized._users_requester_id || "",
        _groups_assign_id: normalized._groups_assign_id ?? 0, // Default to 0 if not set
        _groups_assign_label: normalized._groups_assign_label || labels._groups_id_assign_label || (normalized._groups_assign_id && normalized._groups_assign_id !== 0 ? `Group ${normalized._groups_assign_id}` : "Unassigned"),
        type_label: normalized.type_label || labels.type_label || "Unknown",
      };

      // Use upsert: insert if not exists, update if exists
      // Supabase upsert uses the primary key (id) to determine insert vs update
      const { data, error } = await getSupabaseClient()
        .from("ticket_details")
        .upsert(finalData, {
          onConflict: "id", // Use id as the conflict key
        })
        .select()
        .single();

      if (error) {
        throw error;
      }

      return {
        success: true,
        ticket_id: normalized.id,
        action: "upserted",
        data,
      };
    } catch (error) {
      console.error(`❌ Failed to sync ticket ${glpiTicket?.id || "unknown"}:`, error);
      return {
        success: false,
        ticket_id: glpiTicket?.id || "unknown",
        error: error.message,
      };
    }
  }

  /**
   * Main sync function: Polls GLPI and syncs all new/updated tickets
   */
  async syncTicketsFromGLPI(options = {}) {
    const {
      sinceMinutes = null, // Override: sync tickets from last N minutes
      maxTickets = 1000, // Maximum tickets to sync per run
      batchSize = 100, // Tickets per API call
    } = options;

    const startTime = new Date();
    const results = {
      synced: [],
      failed: [],
      skipped: [],
      total: 0,
      startTime: startTime.toISOString(),
    };

    try {
      console.log("🚀 Starting GLPI polling sync...");

      // Get last sync time
      let sinceDate;
      if (sinceMinutes) {
        sinceDate = new Date();
        sinceDate.setMinutes(sinceDate.getMinutes() - sinceMinutes);
        console.log(`⏰ Using override sync window: last ${sinceMinutes} minutes`);
      } else {
        sinceDate = await this.getLastSyncTime();
      }

      console.log(`📅 Syncing tickets updated since: ${sinceDate.toISOString()}`);

      // Fetch tickets with pagination
      let allTickets = [];
      let currentStart = 0;
      let hasMore = true;
      let fetchCount = 0;

      while (hasMore && allTickets.length < maxTickets) {
        const fetchResult = await this.fetchTicketsFromGLPI(sinceDate, {
          limit: batchSize,
          start: currentStart,
        });

        allTickets = allTickets.concat(fetchResult.tickets);
        hasMore = fetchResult.hasMore;
        currentStart = fetchResult.nextStart || currentStart + batchSize;
        fetchCount++;

        console.log(
          `📊 Progress: ${allTickets.length} tickets fetched (${fetchCount} API calls)`
        );

        // Safety limit to prevent infinite loops
        if (fetchCount > 50) {
          console.warn("⚠️ Reached maximum fetch iterations (50), stopping pagination");
          break;
        }
      }

      results.total = allTickets.length;
      console.log(`✅ Fetched ${allTickets.length} tickets from GLPI`);

      if (allTickets.length === 0) {
        console.log("ℹ️ No tickets to sync");
        await this.updateLastSyncTime(startTime);
        return results;
      }

      // Filter tickets: Only sync tickets with GLPI Website (8) as request source
      // Skip tickets created via Email (2), Chat (7), or other sources
      const glpiTickets = allTickets.filter(ticket => {
        const requestType = ticket.requesttypes_id || ticket.requesttype_id;
        // Only sync tickets from GLPI Website (8) or tickets without a request type (will be set to 8)
        // Skip tickets explicitly from other sources (Email=2, Chat=7, etc.)
        if (requestType && requestType !== 8) {
          console.log(`⏭️ Skipping ticket ${ticket.id || ticket['2']}: request source is ${requestType} (not GLPI Website)`);
          results.skipped.push({
            ticket_id: ticket.id || ticket['2'],
            reason: `Request source is ${requestType}, not GLPI Website (8)`,
          });
          return false;
        }
        return true;
      });

      console.log(`🔄 Syncing ${glpiTickets.length} GLPI Website tickets to Supabase (${allTickets.length - glpiTickets.length} skipped)...`);
      let syncedCount = 0;
      let failedCount = 0;

      for (const glpiTicket of glpiTickets) {
        try {
          const result = await this.syncSingleTicket(glpiTicket);
          
          if (result.success) {
            results.synced.push(result);
            syncedCount++;
            
            if (syncedCount % 10 === 0) {
              console.log(`  ✓ Synced ${syncedCount}/${allTickets.length} tickets...`);
            }
          } else {
            results.failed.push(result);
            failedCount++;
          }
        } catch (error) {
          results.failed.push({
            success: false,
            ticket_id: glpiTicket.id || "unknown",
            error: error.message,
          });
          failedCount++;
        }
      }

      // Only update last sync time if we actually found and processed tickets
      // This prevents updating sync time when no tickets are found
      if (allTickets.length > 0) {
        await this.updateLastSyncTime(startTime);
      } else {
        console.log("ℹ️ No tickets found - keeping existing last sync time");
      }

      const endTime = new Date();
      const duration = ((endTime - startTime) / 1000).toFixed(2);

      results.endTime = endTime.toISOString();
      results.duration = `${duration}s`;
      results.summary = {
        total: results.total,
        synced: syncedCount,
        failed: failedCount,
        success_rate: `${((syncedCount / results.total) * 100).toFixed(1)}%`,
      };

      console.log("✅ GLPI sync completed:", results.summary);
      console.log(`⏱️ Duration: ${duration}s`);

      if (failedCount > 0) {
        console.warn(`⚠️ ${failedCount} tickets failed to sync`);
        console.warn("Failed tickets:", results.failed.slice(0, 5)); // Log first 5 failures
      }

      return results;
    } catch (error) {
      console.error("💥 GLPI polling sync failed:", error);
      results.error = error.message;
      results.endTime = new Date().toISOString();
      throw error;
    }
  }

  /**
   * Get sync status and statistics
   */
  async getSyncStatus() {
    const lastSync = await this.getLastSyncTime();
    
    return {
      lastSyncTime: lastSync?.toISOString() || null,
      service: "glpi-polling",
      status: "ready",
    };
  }
}

export const glpiPollingService = new GLPIPollingService();

