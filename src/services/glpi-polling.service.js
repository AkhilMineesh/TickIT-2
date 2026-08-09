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
        console.log(
          `📅 Last sync time from DB: ${this.lastSyncTime.toISOString()}`
        );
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
        console.log(
          `📅 Last sync time from env: ${this.lastSyncTime.toISOString()}`
        );
        return this.lastSyncTime;
      }

      // Default: Last 1 hour (for initial sync)
      const defaultTime = new Date();
      defaultTime.setHours(defaultTime.getHours() - 1);
      this.lastSyncTime = defaultTime;
      console.log(
        `📅 Using default sync time (last hour): ${this.lastSyncTime.toISOString()}`
      );
      return this.lastSyncTime;
    } catch (error) {
      console.warn(
        "⚠️ Could not retrieve last sync time, using default:",
        error.message
      );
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
        console.warn(
          "⚠️ Could not update last sync time in DB:",
          error.message
        );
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
        available_fields: Object.keys(ticket).filter((k) =>
          k.toLowerCase().includes("group")
        ),
      });
    } else {
      // Log all ticket fields to help debug group assignment
      console.log(
        `🔍 Ticket ${ticket.id} - No group assignment found. Available fields:`,
        {
          all_fields: Object.keys(ticket),
          group_related_fields: Object.keys(ticket).filter((k) =>
            k.toLowerCase().includes("group")
          ),
          sample_values: Object.entries(ticket)
            .slice(0, 10)
            .map(([k, v]) => ({ [k]: typeof v === "object" ? "object" : v })),
        }
      );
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

      // Group assignments (use null if not set, database should allow NULL)
      _groups_assign_id: groupsAssignId || null,

      // Type
      type_id: ticket.type || ticket.type_id,

      // New schema fields - map content to issue_description
      issue_description: cleanContent || null,
      troubleshooting_attempted: ticket.troubleshooting_attempted || null,
      system_details: ticket.system_details || null,

      // Timestamps (GLPI uses Unix timestamps or ISO strings)
      // Convert to ISO string if needed
      // Use current time as fallback if parsing fails
      created_at: (() => {
        const rawCreatedAt = ticket.date_creation || ticket.date;
        const parsed = this.parseGLPITimestamp(rawCreatedAt);
        if (!parsed && rawCreatedAt) {
          console.warn(
            `⚠️ Failed to parse created_at timestamp for ticket ${ticket.id}:`,
            {
              raw_value: rawCreatedAt,
              type: typeof rawCreatedAt,
            }
          );
        }
        return parsed || new Date().toISOString();
      })(),
      updated_at: (() => {
        const rawUpdatedAt =
          ticket.date_mod || ticket.date_creation || ticket.date;
        const parsed = this.parseGLPITimestamp(rawUpdatedAt);
        if (!parsed && rawUpdatedAt) {
          console.warn(
            `⚠️ Failed to parse updated_at timestamp for ticket ${ticket.id}:`,
            {
              raw_value: rawUpdatedAt,
              type: typeof rawUpdatedAt,
            }
          );
        }
        return parsed || new Date().toISOString();
      })(),
    };

    // Don't remove null values - some fields may be required by database
    // Just remove undefined values
    return Object.fromEntries(
      Object.entries(normalized).filter(([_, value]) => value !== undefined)
    );
  }

  /**
   * Parse GLPI timestamp to ISO string
   * Handles multiple GLPI timestamp formats:
   * - ISO strings (e.g., "2024-01-01T12:00:00Z")
   * - Unix timestamps (seconds since epoch)
   * - GLPI date format: "YYYY-MM-DD HH:MM:SS" (without timezone)
   * - Date objects
   */
  parseGLPITimestamp(timestamp) {
    if (!timestamp) return null;

    // If it's already a Date object, convert to ISO
    if (timestamp instanceof Date) {
      return timestamp.toISOString();
    }

    // If it's already an ISO string, return as-is (but ensure it's valid)
    if (typeof timestamp === "string" && timestamp.includes("T")) {
      const date = new Date(timestamp);
      if (!isNaN(date.getTime())) {
        return date.toISOString();
      }
    }

    // Handle GLPI date format: "YYYY-MM-DD HH:MM:SS" (without timezone)
    // GLPI often returns dates in this format
    if (typeof timestamp === "string") {
      // Try to parse "YYYY-MM-DD HH:MM:SS" format
      const glpiDateMatch = timestamp.match(
        /^(\d{4})-(\d{2})-(\d{2})\s+(\d{2}):(\d{2}):(\d{2})/
      );
      if (glpiDateMatch) {
        const [, year, month, day, hour, minute, second] = glpiDateMatch;
        const date = new Date(
          Date.UTC(
            parseInt(year, 10),
            parseInt(month, 10) - 1, // Month is 0-indexed
            parseInt(day, 10),
            parseInt(hour, 10),
            parseInt(minute, 10),
            parseInt(second, 10)
          )
        );
        if (!isNaN(date.getTime())) {
          return date.toISOString();
        }
      }

      // Try to parse as regular date string
      const date = new Date(timestamp);
      if (!isNaN(date.getTime()) && date.getFullYear() > 1970) {
        // Only accept dates after 1970 (to avoid epoch issues)
        return date.toISOString();
      }
    }

    // If it's a Unix timestamp (number or string number)
    // GLPI may return timestamps in seconds (not milliseconds)
    const unixTime =
      typeof timestamp === "number" ? timestamp : parseInt(timestamp, 10);
    if (!isNaN(unixTime) && unixTime > 0) {
      // Check if it's in seconds (less than year 2100 in seconds) or milliseconds
      const date =
        unixTime > 10000000000
          ? new Date(unixTime) // Milliseconds
          : new Date(unixTime * 1000); // Seconds

      // Only accept reasonable dates (after 1970 and before 2100)
      if (
        !isNaN(date.getTime()) &&
        date.getFullYear() > 1970 &&
        date.getFullYear() < 2100
      ) {
        return date.toISOString();
      }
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
      console.log(
        `🔍 Fetching tickets from GLPI since ${sinceDate.toISOString()}...`
      );

      // GLPI search API criteria
      // Search for tickets that were EITHER created OR modified since last sync
      // This ensures newly created tickets are detected even if they haven't been modified
      const unixTimestamp = Math.floor(sinceDate.getTime() / 1000);

      // Try with date filter: search for tickets modified OR created since last sync
      // Use OR logic to catch both newly created and recently modified tickets
      const searchCriteria = [
        {
          link: "OR", // Use OR logic to match either condition
          criteria: [
            {
              field: 19, // date_mod field ID
              searchtype: "morethan",
              value: unixTimestamp - 1,
            },
            {
              field: 15, // date_creation field ID (common GLPI field ID)
              searchtype: "morethan",
              value: unixTimestamp - 1,
            },
          ],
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
        console.log(
          "⚠️ Date filter returned no results, trying without date filter..."
        );

        // Fallback: Fetch tickets without date filter and filter in code
        const fallbackParams = {
          range: `${start}-${start + limit - 1}`,
          sort: 19,
          order: "DESC",
        };

        response = await glpi.searchTickets(fallbackParams);

        if (response && response.data && response.data.length > 0) {
          console.log(
            `📦 Fetched ${response.data.length} tickets without date filter, filtering in code...`
          );

          // Filter tickets by date_mod OR date_creation in code
          // GLPI returns dates as "YYYY-MM-DD HH:MM:SS" format
          const filteredTickets = response.data.filter((ticket) => {
            // Check both date_mod (field 19) and date_creation (field 15)
            const dateModStr = ticket["19"] || ticket.date_mod;
            const dateCreationStr = ticket["15"] || ticket.date_creation;

            // Parse and check date_mod
            if (dateModStr) {
              try {
                const ticketDateMod = new Date(
                  dateModStr.replace(" ", "T") + "Z"
                );
                if (ticketDateMod > sinceDate) return true;
              } catch (e) {
                // Ignore parsing errors
              }
            }

            // Parse and check date_creation (for newly created tickets)
            if (dateCreationStr) {
              try {
                const ticketDateCreation = new Date(
                  dateCreationStr.replace(" ", "T") + "Z"
                );
                if (ticketDateCreation > sinceDate) return true;
              } catch (e) {
                // Ignore parsing errors
              }
            }

            return false;
          });

          // Replace response data with filtered results
          response = {
            ...response,
            data: filteredTickets,
            count: filteredTickets.length,
            totalcount: filteredTickets.length, // Approximate
          };

          console.log(
            `✅ Filtered to ${filteredTickets.length} tickets matching date criteria`
          );
        }
      }

      // Handle null/empty responses after fallback
      if (!response || response === null) {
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

      // Check if response is an empty object or has no data
      if (typeof response === "object" && Object.keys(response).length === 0) {
        console.log("ℹ️ GLPI returned empty object (no tickets found)");
        return {
          tickets: [],
          hasMore: false,
          totalCount: 0,
          nextStart: null,
        };
      }

      if (Array.isArray(response)) {
        // Direct array response
        ticketData = response;
        totalCount = response.length;
      } else if (response.data && Array.isArray(response.data)) {
        ticketData = response.data;
        totalCount =
          response.totalcount || response.count || response.data.length;
      } else if (response[0] && Array.isArray(response[0])) {
        // GLPI can return nested array: [[tickets...], totalcount]
        ticketData = response[0];
        totalCount = response[1] || response[0].length;
      } else if (
        typeof response === "object" &&
        response.length !== undefined
      ) {
        // Array-like object
        ticketData = Array.from(response);
        totalCount = ticketData.length;
      } else {
        // Log more details for debugging, but treat as empty result
        console.log("ℹ️ GLPI response format not recognized, treating as empty result");
        console.log("Response type:", typeof response);
        console.log("Response keys:", response ? Object.keys(response) : "null");
        return {
          tickets: [],
          hasMore: false,
          totalCount: 0,
          nextStart: null,
        };
      }

      console.log(
        `📦 Received ${ticketData.length} tickets from GLPI (total available: ${totalCount})`
      );

      // GLPI search returns tickets with field IDs as keys (e.g., '1', '2', '19')
      // We need to extract ticket IDs and fetch full details
      // Field '2' is typically the ticket ID in GLPI search results
      const ticketIds = ticketData
        .map((ticket) => {
          // Handle both formats: field ID keys or named fields
          return ticket["2"] || ticket.id || ticket[0]?.id;
        })
        .filter((id) => id != null);

      console.log(
        `🔄 Fetching full details for ${ticketIds.length} tickets...`
      );

      // Fetch full ticket details for each ticket ID
      // This gives us proper field names instead of field IDs
      const fullTickets = [];
      for (const ticketId of ticketIds) {
        try {
          const fullTicket = await glpi.getTicket(ticketId);
          fullTickets.push(fullTicket);
        } catch (error) {
          console.warn(
            `⚠️ Failed to fetch full details for ticket ${ticketId}:`,
            error.message
          );
          // Fall back to search result if available
          const searchTicket = ticketData.find(
            (t) => (t["2"] || t.id) === ticketId
          );
          if (searchTicket) {
            fullTickets.push(searchTicket);
          }
        }
      }

      // Determine if there are more results
      const hasMore = ticketData.length === limit && start + limit < totalCount;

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
      const groupResponse = await glpi.request(
        `/Ticket/${ticketId}/Group_Ticket`
      );

      if (!groupResponse) {
        return null;
      }

      // GLPI can return array or object
      const groups = Array.isArray(groupResponse)
        ? groupResponse
        : groupResponse.data || [groupResponse];

      // Find the assigned group (type = 2 means assigned, type = 1 means observer)
      const assignedGroup = groups.find((g) => g.type === 2 || g.groups_id);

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
      console.warn(
        `⚠️ Failed to fetch group assignment for ticket ${ticketId}:`,
        error.message
      );
      return null;
    }
  }

  /**
   * Map GLPI user ID to Supabase user ID
   * Looks up the Supabase user_id by matching glpi_id in the users table
   */
  async mapGLPIUserIdToSupabaseUserId(glpiUserId) {
    if (!glpiUserId) return null;

    try {
      const { data, error } = await getSupabaseClient()
        .from("users")
        .select("user_id")
        .eq("glpi_id", glpiUserId)
        .maybeSingle();

      if (error) {
        console.warn(
          `⚠️ Error mapping GLPI user ID ${glpiUserId} to Supabase user ID:`,
          error.message
        );
        return null;
      }

      if (data) {
        console.log(
          `✅ Mapped GLPI user ID ${glpiUserId} to Supabase user ID: ${data.user_id}`
        );
        // Ensure user_id is a number (bigint)
        const userId = parseInt(data.user_id, 10);
        if (isNaN(userId)) {
          console.warn(`⚠️ Supabase user_id "${data.user_id}" is not numeric`);
          return null;
        }
        return userId;
      }

      // User not found in Supabase - log warning
      console.warn(
        `⚠️ GLPI user ID ${glpiUserId} not found in Supabase users table`
      );
      return null;
    } catch (error) {
      console.warn(
        `⚠️ Failed to map GLPI user ID ${glpiUserId}:`,
        error.message
      );
      return null;
    }
  }

  /**
   * Find a valid numeric user_id from the users table
   * Used as fallback when GLPI user cannot be mapped
   * @returns {Promise<number|null>} Numeric user_id or null if none found
   */
  async findValidNumericUserId() {
    try {
      // Get all users and find one with numeric user_id
      const { data: users, error } = await getSupabaseClient()
        .from("users")
        .select("user_id")
        .limit(100);

      if (error) {
        console.error("❌ Error fetching users for fallback:", error.message);
        return null;
      }

      if (!users || users.length === 0) {
        console.error("❌ No users found in database");
        return null;
      }

      // Find first user with numeric user_id
      for (const user of users) {
        const userId = parseInt(user.user_id, 10);
        if (!isNaN(userId) && userId > 0) {
          // Verify user exists
          const { data: verifyUser } = await getSupabaseClient()
            .from("users")
            .select("user_id")
            .eq("user_id", userId.toString())
            .maybeSingle();

          if (verifyUser) {
            console.log(`✅ Found valid numeric user_id: ${userId}`);
            return userId;
          }
        }
      }

      console.error("❌ No numeric user_id found in users table");
      return null;
    } catch (error) {
      console.error("❌ Error finding valid numeric user_id:", error.message);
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

      // If group assignment is missing, try to fetch it from GLPI Group_Ticket endpoint
      if (!normalized._groups_assign_id || normalized._groups_assign_id === 0) {
        console.log(
          `🔍 Group assignment missing for ticket ${normalized.id}, fetching from GLPI...`
        );
        const groupId = await this.fetchTicketGroupAssignment(normalized.id);
        if (groupId) {
          normalized._groups_assign_id = groupId;
          console.log(
            `✅ Updated group assignment for ticket ${normalized.id}: ${groupId}`
          );
        } else {
          // Use intelligent auto-assignment if no group is assigned
          console.log(
            `🤖 No group assignment found for ticket ${normalized.id}, using intelligent auto-assignment...`
          );
          try {
            const { ticketAutoAssignment } = await import(
              "./ticket-auto-assignment.service.js"
            );
            const assignment = await ticketAutoAssignment.checkAndAssign(
              normalized,
              "glpi"
            );
            if (assignment.assigned && assignment.team_id) {
              normalized._groups_assign_id = assignment.team_id;
              normalized._groups_assign_label =
                assignment.team_name || `Team ${assignment.team_id}`;
              console.log(
                `✅ Auto-assigned ticket ${normalized.id} to Team ${
                  assignment.team_id
                } (${assignment.team_name || "Unknown"})`
              );
              console.log(
                `   Confidence: ${
                  assignment.confidence || "N/A"
                }% | Reasoning: ${assignment.reasoning || "N/A"}`
              );
            } else {
              // Fallback to default group ID (1 = Network Team) if auto-assignment fails
              normalized._groups_assign_id = 1;
              console.log(
                `⚠️ Auto-assignment failed, using default group ID: 1`
              );
            }
          } catch (error) {
            console.error(`❌ Error in auto-assignment:`, error);
            // Fallback to default group ID (1 = Network Team) if auto-assignment fails
            normalized._groups_assign_id = 1;
            console.log(`⚠️ Using default group ID: 1 (fallback)`);
          }
        }
      }

      // Map GLPI requester ID to Supabase user_id (CRITICAL: must map before upsert)
      // GLPI uses its own user IDs, but Supabase users table uses user_id with glpi_id mapping
      let finalRequesterId = null;
      if (
        normalized._users_requester_id &&
        normalized._users_requester_id !== 0
      ) {
        console.log(
          `🔄 Mapping GLPI requester ID ${normalized._users_requester_id} to Supabase user_id for ticket ${normalized.id}...`
        );

        // Try to map GLPI user ID to Supabase user_id
        finalRequesterId = await this.mapGLPIUserIdToSupabaseUserId(
          normalized._users_requester_id
        );

        if (!finalRequesterId) {
          // If mapping fails, try to find a valid numeric user_id as fallback
          console.warn(
            `⚠️ Failed to map GLPI user ID ${normalized._users_requester_id} to Supabase user_id for ticket ${normalized.id}`
          );

          // Find a valid numeric user_id from the users table
          finalRequesterId = await this.findValidNumericUserId();

          if (finalRequesterId) {
            console.log(
              `✅ Using fallback user_id ${finalRequesterId} for ticket ${normalized.id}`
            );
          } else {
            throw new Error(
              `No valid Supabase user_id found. GLPI user ID ${normalized._users_requester_id} cannot be mapped, and no fallback user exists. Please ensure at least one user has a numeric user_id in the users table.`
            );
          }
        } else {
          console.log(
            `✅ Mapped GLPI user ID ${normalized._users_requester_id} to Supabase user_id ${finalRequesterId} for ticket ${normalized.id}`
          );
        }
      } else {
        // No requester ID from GLPI - find a valid numeric user_id as fallback
        console.warn(
          `⚠️ No requester ID found for ticket ${normalized.id}, finding fallback user...`
        );

        // Find a valid numeric user_id from the users table
        finalRequesterId = await this.findValidNumericUserId();

        if (!finalRequesterId) {
          throw new Error(
            `No valid Supabase user_id found for ticket ${normalized.id}. Please ensure at least one user has a numeric user_id in the users table.`
          );
        }

        console.log(
          `✅ Using fallback user_id ${finalRequesterId} for ticket ${normalized.id}`
        );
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
      // Remove 'content' field as it doesn't exist in ticket_details table
      const { content, ...normalizedWithoutContent } = normalized;
      const finalData = {
        ...normalizedWithoutContent,
        // Use mapped Supabase user_id (not GLPI user ID)
        _users_requester_id: finalRequesterId,
        status_label:
          normalized.status_label || labels.status_label || "Unknown",
        requesttypes_label:
          normalized.requesttypes_label ||
          labels.requesttypes_label ||
          "Unknown",
        urgency_label:
          normalized.urgency_label || labels.urgency_label || "Unknown",
        impact_label:
          normalized.impact_label || labels.impact_label || "Unknown",
        priority_label:
          normalized.priority_label || labels.priority_label || "Unknown",
        itilcategory_label:
          normalized.itilcategory_label ||
          labels.itilcategory_label ||
          "Uncategorized",
        _users_requester_label:
          normalized._users_requester_label ||
          normalized._users_requester_id ||
          "",
        // Use default group ID (1) if not set (database requires NOT NULL for _groups_assign_id)
        // Convert 0 or null to default group ID 1
        _groups_assign_id:
          normalized._groups_assign_id && normalized._groups_assign_id !== 0
            ? normalized._groups_assign_id
            : 1,
        _groups_assign_label:
          normalized._groups_assign_label ||
          labels._groups_id_assign_label ||
          (normalized._groups_assign_id
            ? `Group ${normalized._groups_assign_id}`
            : "Unassigned"),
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

      // After syncing, ensure ticket is assigned based on workload if it has a team but no user assignment
      // Only assign if:
      // 1. Ticket has a team assignment (_groups_assign_id) and it's not the default (1)
      // 2. Ticket doesn't have a user assignment (_users_id_assign is null or 0)
      // 3. Ticket is not solved/closed (status_id 5 or 6)
      const syncedTicket = data;
      const isClosed =
        syncedTicket.status_id === 5 || syncedTicket.status_id === 6; // Solved or Closed
      const hasTeam =
        syncedTicket._groups_assign_id &&
        syncedTicket._groups_assign_id !== 0 &&
        syncedTicket._groups_assign_id !== 1;
      const hasNoUserAssignment =
        !syncedTicket._users_id_assign || syncedTicket._users_id_assign === 0;

      if (hasTeam && hasNoUserAssignment && !isClosed) {
        try {
          console.log(
            `👤 Ticket ${syncedTicket.id} has team ${syncedTicket._groups_assign_id} but no user assignment. Assigning based on workload...`
          );

          const { ticketAssignment } = await import(
            "./ticket-assignment.service.js"
          );
          const assignmentResult = await ticketAssignment.assignTicketToMember(
            syncedTicket.id,
            syncedTicket._groups_assign_id
          );

          console.log(
            `✅ Ticket ${syncedTicket.id} assigned to ${assignmentResult.assignedToName} (workload-based assignment after sync)`
          );
        } catch (assignmentError) {
          // Non-critical: log error but don't fail the sync
          console.error(
            `⚠️ Failed to assign ticket ${syncedTicket.id} after sync (non-critical):`,
            assignmentError.message
          );
        }
      }

      return {
        success: true,
        ticket_id: normalized.id,
        action: "upserted",
        data,
      };
    } catch (error) {
      console.error(
        `❌ Failed to sync ticket ${glpiTicket?.id || "unknown"}:`,
        error
      );
      return {
        success: false,
        ticket_id: glpiTicket?.id || "unknown",
        error: error.message,
      };
    }
  }

  /**
   * Fetch and sync a single ticket by ID from GLPI to Supabase
   * @param {number} ticketId - The GLPI ticket ID to sync
   * @returns {Promise<Object>} Sync result with success status and ticket details
   */
  async syncTicketById(ticketId) {
    try {
      console.log(`🔍 Fetching ticket ${ticketId} from GLPI...`);

      // Fetch the ticket from GLPI
      const glpiTicket = await glpi.request(`/Ticket/${ticketId}`);

      if (!glpiTicket) {
        throw new Error(`Ticket ${ticketId} not found in GLPI`);
      }

      console.log(`✅ Fetched ticket ${ticketId} from GLPI`);

      // Sync the ticket
      const result = await this.syncSingleTicket(glpiTicket);

      if (result.success) {
        console.log(`✅ Successfully synced ticket ${ticketId} to Supabase`);
      } else {
        console.error(`❌ Failed to sync ticket ${ticketId}:`, result.error);
      }

      return result;
    } catch (error) {
      console.error(`❌ Error syncing ticket ${ticketId}:`, error);
      return {
        success: false,
        ticket_id: ticketId,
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
        console.log(
          `⏰ Using override sync window: last ${sinceMinutes} minutes`
        );
      } else {
        sinceDate = await this.getLastSyncTime();
      }

      console.log(
        `📅 Syncing tickets updated since: ${sinceDate.toISOString()}`
      );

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
          console.warn(
            "⚠️ Reached maximum fetch iterations (50), stopping pagination"
          );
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

      // Sync ALL tickets from GLPI, regardless of requesttypes_id
      // When syncing from GLPI, we want to capture all tickets created in GLPI
      // The requesttypes_id will be set to 8 (GLPI Website) during normalization if not already set
      const glpiTickets = allTickets;

      console.log(
        `🔄 Syncing ${glpiTickets.length} tickets from GLPI to Supabase...`
      );
      let syncedCount = 0;
      let failedCount = 0;

      for (const glpiTicket of glpiTickets) {
        try {
          const result = await this.syncSingleTicket(glpiTicket);

          if (result.success) {
            results.synced.push(result);
            syncedCount++;

            if (syncedCount % 10 === 0) {
              console.log(
                `  ✓ Synced ${syncedCount}/${allTickets.length} tickets...`
              );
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
