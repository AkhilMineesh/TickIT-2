/**
 * Ticket Rate Limiter Service
 * Prevents users from spamming tickets by enforcing rate limits:
 * - 1 ticket every 2 minutes (time-based)
 * - Maximum 20 tickets per day (count-based)
 */

import "dotenv/config";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

class TicketRateLimiterService {
  // Rate limit configuration
  static MIN_TIME_BETWEEN_TICKETS_MS = 2 * 60 * 1000; // 2 minutes
  static MAX_TICKETS_PER_DAY = 20;

  /**
   * Check if user can create a ticket based on rate limits
   * @param {string|number} userIdentifier - User's email address or user ID
   * @returns {Promise<{allowed: boolean, reason?: string, waitTime?: number}>}
   */
  async checkRateLimit(userIdentifier) {
    if (!userIdentifier) {
      // Allow anonymous tickets (but could be restricted if needed)
      return { allowed: true };
    }

    try {
      const now = new Date();
      const todayStart = new Date(now);
      todayStart.setHours(0, 0, 0, 0);
      const todayStartISO = todayStart.toISOString();

      // Determine if userIdentifier is a number (user ID) or string (email)
      const isNumeric =
        typeof userIdentifier === "number" ||
        (typeof userIdentifier === "string" &&
          !isNaN(Number(userIdentifier)) &&
          !userIdentifier.includes("@"));

      let userId = null;
      let userEmail = null;

      if (isNumeric) {
        // It's a user ID - convert to string since user_id is VARCHAR
        userId = String(userIdentifier);

        // Get user email from users table for solman_tickets query
        const { data: userData } = await supabase
          .from("users")
          .select("email, user_id")
          .eq("user_id", userId)
          .maybeSingle();

        userEmail = userData?.email || null;
      } else {
        // It's an email - get user ID from users table
        userEmail = userIdentifier;
        const { data: userData } = await supabase
          .from("users")
          .select("user_id, email")
          .eq("email", userEmail)
          .maybeSingle();

        userId = userData?.user_id ? String(userData.user_id) : null;
      }

      // Build queries based on what we have
      const queries = [];

      // Query ticket_details by user ID (if we have it)
      // Note: Column name is _users_requester_id (not _users_id_requester)
      if (userId) {
        queries.push(
          supabase
            .from("ticket_details")
            .select("id, created_at")
            .eq("_users_requester_id", userId)
            .gte("created_at", todayStartISO)
            .order("created_at", { ascending: false })
            .limit(10)
        );
      } else {
        queries.push(Promise.resolve({ data: [], error: null }));
      }

      // Query solman_tickets by email (if we have it)
      if (userEmail) {
        queries.push(
          supabase
            .from("solman_tickets")
            .select("id, created_at")
            .eq("requester_email", userEmail)
            .gte("created_at", todayStartISO)
            .order("created_at", { ascending: false })
            .limit(10)
        );
      } else {
        queries.push(Promise.resolve({ data: [], error: null }));
      }

      const [ticketDetailsResult, solmanTicketsResult] = await Promise.all(
        queries
      );

      // Log for debugging
      console.log("🔍 Rate Limit Check:", {
        userIdentifier,
        isNumeric,
        userId,
        userEmail,
        ticketDetailsCount: ticketDetailsResult.data?.length || 0,
        solmanTicketsCount: solmanTicketsResult.data?.length || 0,
        ticketDetailsError: ticketDetailsResult.error?.message,
        solmanTicketsError: solmanTicketsResult.error?.message,
      });

      // Combine tickets from both sources
      const allRecentTickets = [
        ...(ticketDetailsResult.data || []),
        ...(solmanTicketsResult.data || []),
      ].sort((a, b) => {
        const dateA = new Date(a.created_at);
        const dateB = new Date(b.created_at);
        return dateB - dateA; // Most recent first
      });

      console.log("📊 All Recent Tickets:", {
        total: allRecentTickets.length,
        tickets: allRecentTickets.map((t) => ({
          id: t.id,
          created_at: t.created_at,
        })),
      });

      // Check 1: Daily limit (max 20 tickets per day)
      const ticketsToday = allRecentTickets.filter((ticket) => {
        const ticketDate = new Date(ticket.created_at);
        return ticketDate >= todayStart;
      }).length;

      if (ticketsToday >= this.constructor.MAX_TICKETS_PER_DAY) {
        // Calculate time until midnight of today (when the daily limit resets)
        const tomorrow = new Date(now);
        tomorrow.setDate(tomorrow.getDate() + 1);
        tomorrow.setHours(0, 0, 0, 0);
        const waitTimeSeconds = Math.ceil((tomorrow - now) / 1000); // seconds until midnight
        const waitTimeMinutes = Math.ceil(waitTimeSeconds / 60); // minutes until midnight
        const waitTimeHours = Math.ceil(waitTimeMinutes / 60); // hours until midnight

        return {
          allowed: false,
          reason: `You have reached the daily limit of ${this.constructor.MAX_TICKETS_PER_DAY} tickets. Please wait until tomorrow to create more tickets.`,
          waitTime: waitTimeSeconds, // Return in seconds for consistency
          waitTimeMinutes: waitTimeMinutes,
          waitTimeHours: waitTimeHours,
          limitType: "daily",
        };
      }

      // Check 2: Time-based limit (minimum 2 minutes between tickets)
      if (allRecentTickets.length > 0) {
        const lastTicket = allRecentTickets[0];
        const lastTicketTime = new Date(lastTicket.created_at);
        const timeSinceLastTicket = now - lastTicketTime;

        if (
          timeSinceLastTicket < this.constructor.MIN_TIME_BETWEEN_TICKETS_MS
        ) {
          const waitTimeSeconds = Math.ceil(
            (this.constructor.MIN_TIME_BETWEEN_TICKETS_MS -
              timeSinceLastTicket) /
              1000
          ); // seconds to wait
          const waitTimeMinutes = Math.ceil(waitTimeSeconds / 60);

          return {
            allowed: false,
            reason: `Please wait ${waitTimeMinutes} minute(s) before creating another ticket. You already have an open ticket for this issue.`,
            waitTime: waitTimeSeconds, // Return in seconds for consistency
            waitTimeMinutes: waitTimeMinutes,
            limitType: "time",
          };
        }
      }

      // All checks passed
      return { allowed: true };
    } catch (error) {
      console.error("Error checking rate limit:", error);
      // On error, allow ticket creation (fail open) to avoid blocking legitimate users
      // In production, you might want to log this and fail closed
      return { allowed: true };
    }
  }

  /**
   * Get user's ticket creation statistics
   * @param {string|number} userIdentifier - User's email address or user ID
   * @returns {Promise<{ticketsToday: number, lastTicketTime: Date|null, canCreate: boolean}>}
   */
  async getUserTicketStats(userIdentifier) {
    if (!userIdentifier) {
      return { ticketsToday: 0, lastTicketTime: null, canCreate: true };
    }

    try {
      const now = new Date();
      const todayStart = new Date(now);
      todayStart.setHours(0, 0, 0, 0);
      const todayStartISO = todayStart.toISOString();

      // Determine if userIdentifier is a number (user ID) or string (email)
      const isNumeric =
        typeof userIdentifier === "number" ||
        (typeof userIdentifier === "string" &&
          !isNaN(Number(userIdentifier)) &&
          !userIdentifier.includes("@"));

      let userId = null;
      let userEmail = null;

      if (isNumeric) {
        // Convert to string since user_id is VARCHAR
        userId = String(userIdentifier);
        const { data: userData } = await supabase
          .from("users")
          .select("email, user_id")
          .eq("user_id", userId)
          .maybeSingle();
        userEmail = userData?.email || null;
      } else {
        userEmail = userIdentifier;
        const { data: userData } = await supabase
          .from("users")
          .select("user_id, email")
          .eq("email", userEmail)
          .maybeSingle();
        userId = userData?.user_id ? String(userData.user_id) : null;
      }

      const queries = [];

      if (userId) {
        queries.push(
          supabase
            .from("ticket_details")
            .select("id, created_at")
            .eq("_users_requester_id", userId)
            .gte("created_at", todayStartISO)
            .order("created_at", { ascending: false })
        );
      } else {
        queries.push(Promise.resolve({ data: [], error: null }));
      }

      if (userEmail) {
        queries.push(
          supabase
            .from("solman_tickets")
            .select("id, created_at")
            .eq("requester_email", userEmail)
            .gte("created_at", todayStartISO)
            .order("created_at", { ascending: false })
        );
      } else {
        queries.push(Promise.resolve({ data: [], error: null }));
      }

      const [ticketDetailsResult, solmanTicketsResult] = await Promise.all(
        queries
      );

      const allTicketsToday = [
        ...(ticketDetailsResult.data || []),
        ...(solmanTicketsResult.data || []),
      ].sort((a, b) => {
        const dateA = new Date(a.created_at);
        const dateB = new Date(b.created_at);
        return dateB - dateA;
      });

      const ticketsToday = allTicketsToday.length;
      const lastTicketTime =
        allTicketsToday.length > 0
          ? new Date(allTicketsToday[0].created_at)
          : null;

      const canCreate =
        ticketsToday < this.constructor.MAX_TICKETS_PER_DAY &&
        (!lastTicketTime ||
          now - lastTicketTime >= this.constructor.MIN_TIME_BETWEEN_TICKETS_MS);

      return {
        ticketsToday,
        lastTicketTime,
        canCreate,
        remainingToday: Math.max(
          0,
          this.constructor.MAX_TICKETS_PER_DAY - ticketsToday
        ),
      };
    } catch (error) {
      console.error("Error getting user ticket stats:", error);
      return { ticketsToday: 0, lastTicketTime: null, canCreate: true };
    }
  }
}

// Export singleton instance
export const ticketRateLimiter = new TicketRateLimiterService();
