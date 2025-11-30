"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useRouter } from "next/navigation";
import TicketStats from "./dashboard/TicketStats";
import EmployeeCharts from "./dashboard/EmployeeCharts";
import { supabase } from "@/lib/supabaseClient";
import { clearUser, getUser } from "@/lib/auth";
import { BookCopy } from "lucide-react";

/**
 * NOTE:
 * - UI (structure & classNames) preserved exactly.
 * - Internal improvements: useMemo/useCallback, helper utilities, safer guards,
 *   reduced recomputation, clearer variable names.
 */

const user = getUser();
/* -----------------------------
   Helper utilities (keeps logic out of JSX)
   ----------------------------- */
const formatTime = (isoOrString) => {
  try {
    const d = new Date(isoOrString);
    return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  } catch {
    return "";
  }
};

const statusToDotClass = (status) => {
  const normalizedStatus = status?.toLowerCase() || "";
  // Map database status labels to UI colors
  if (normalizedStatus.includes("new") || normalizedStatus.includes("open")) {
    return "bg-green-500";
  } else if (
    normalizedStatus.includes("progress") ||
    normalizedStatus.includes("processing") ||
    normalizedStatus.includes("assigned") ||
    normalizedStatus.includes("planned")
  ) {
    return "bg-blue-500";
  } else if (
    normalizedStatus.includes("solved") ||
    normalizedStatus.includes("resolved")
  ) {
    return "bg-gray-500";
  } else if (
    normalizedStatus.includes("closed") ||
    normalizedStatus.includes("pending")
  ) {
    return "bg-purple-500";
  }
  return "bg-gray-500"; // default
};

const urgencyBadgeClass = (urgency) =>
  urgency >= 4
    ? "bg-destructive/10 text-destructive"
    : urgency >= 3
    ? "bg-accent text-accent-foreground"
    : "bg-primary/10 text-primary";

/* -----------------------------
   Main Component
   ----------------------------- */
export default function EmployeeDashboard() {
  const router = useRouter();
  // Tickets state: default to empty array, will be populated from database
  const [tickets, setTickets] = useState([]);

  // Loading state
  const [loading, setLoading] = useState(true);

  // Error state
  const [error, setError] = useState(null);

  // Time range filter for stats cards
  const [statsTimeRange, setStatsTimeRange] = useState("all"); // '24h', '7days', '30days', 'all'

  /* -----------------------------
     Helper function to filter tickets by time range
     ----------------------------- */
  const filterTicketsByTimeRange = useCallback((ticketList, range) => {
    if (!ticketList || ticketList.length === 0) return [];

    // If range is "all", return all tickets without date filtering
    if (range === "all") {
      return ticketList;
    }

    const now = new Date();
    let startDate = new Date();
    switch (range) {
      case "24h":
        startDate.setHours(now.getHours() - 24);
        break;
      case "7days":
        startDate.setDate(now.getDate() - 7);
        break;
      case "30days":
        startDate.setDate(now.getDate() - 30);
        break;
      default:
        startDate.setDate(now.getDate() - 7);
    }

    return ticketList.filter((ticket) => {
      const ticketDate = new Date(ticket.created_at);
      return ticketDate >= startDate;
    });
  }, []);

  /* -----------------------------
     Derived stats (memoized to avoid recompute on every render)
     - filtered by statsTimeRange
     ----------------------------- */
  const stats = useMemo(() => {
    const filteredTickets = filterTicketsByTimeRange(tickets, statsTimeRange);
    return filteredTickets.reduce(
      (acc, t) => {
        acc.total++;
        // Support both schema and legacy status fields
        // Map database status labels to UI status categories
        const status = t.status_label || t.status || "";
        const normalizedStatus = status.toLowerCase();
        if (
          normalizedStatus.includes("new") ||
          normalizedStatus.includes("open")
        ) {
          acc.open++;
        } else if (
          normalizedStatus.includes("in-progress") ||
          normalizedStatus.includes("process") ||
          normalizedStatus.includes("assigned") ||
          normalizedStatus.includes("planned")
        ) {
          acc.inProgress++;
        } else if (
          normalizedStatus.includes("solved") ||
          normalizedStatus.includes("resolved")
        ) {
          acc.resolved++;
        } else if (normalizedStatus.includes("closed")) {
          acc.closed++;
        } else if (normalizedStatus.includes("pending")) {
          acc.pending++;
        }
        return acc;
      },
      { open: 0, inProgress: 0, pending: 0, resolved: 0, closed: 0, total: 0 }
    );
  }, [tickets, statsTimeRange, filterTicketsByTimeRange]);

  /* -----------------------------
     recentTickets derived (memoized)
     - preserves original "last 4" behavior (slice 0..4)
     - filtered by statsTimeRange to show recent tickets matching stats view
     ----------------------------- */
  const recentTickets = useMemo(() => {
    const filteredTickets = filterTicketsByTimeRange(tickets, statsTimeRange);
    return filteredTickets.slice(0, 4);
  }, [tickets, statsTimeRange, filterTicketsByTimeRange]);

  /* -----------------------------
     Fetch tickets from Supabase database
     - loads tickets on component mount
     - handles loading and error states
     ----------------------------- */
  useEffect(() => {
    // Get user outside fetchTickets so it's available for cleanup
    const currentUser = getUser();

    const fetchTickets = async () => {
      if (!supabase) {
        console.error("Supabase client not configured");
        setError(
          "Database connection not configured. Please check your environment variables."
        );
        setTickets([]);
        setSearchResults([]);
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setError(null);

        if (!currentUser) {
          console.warn("User not available, skipping ticket fetch");
          setTickets([]);
          setSearchResults([]);
          setError(null);
          setLoading(false);
          return;
        }

        // Get user's glpi_id for filtering
        const userGlpiId = currentUser.glpi_id;

        if (!userGlpiId) {
          console.warn("User glpi_id not available, skipping ticket fetch");
          setTickets([]);
          setSearchResults([]);
          setError(null);
          setLoading(false);
          return;
        }

        // Fetch tickets from ticket_details table - only tickets requested by this user
        const { data: ticketDetailsData, error: fetchError } = await supabase
          .from("ticket_details")
          .select(
            `
            *,
            requester: _users_requester_id (
              user_id,
              username,
              email,
              full_name
            )
          `
          )
          .eq("_users_requester_id", userGlpiId)
          .order("created_at", { ascending: false });

        if (fetchError) {
          // Check if error has meaningful content (not just an empty object)
          const errorKeys = Object.keys(fetchError || {});
          const hasErrorContent =
            fetchError?.message ||
            fetchError?.code ||
            fetchError?.details ||
            fetchError?.hint ||
            (errorKeys.length > 0 && errorKeys.some((key) => fetchError[key]));

          if (hasErrorContent) {
            console.error("Supabase error fetching ticket_details:", {
              message: fetchError.message,
              code: fetchError.code,
              details: fetchError.details,
              hint: fetchError.hint,
              fullError: fetchError,
            });
            // Set empty data and continue instead of throwing to prevent app crash
            setTickets([]);
            setSearchResults([]);
            setError(fetchError.message || "Failed to fetch tickets");
            setLoading(false);
            return;
          } else {
            // If error is empty or malformed, log warning but continue with data
            console.warn(
              "Supabase returned an empty error object. Continuing with fetched data."
            );
            // Continue processing with the data (ticketDetailsData might still be valid)
          }
        }

        // Fetch Solman tickets raised by this user
        // Match by requester_email or requester_name
        const userEmail = currentUser.email?.toLowerCase() || "";
        const userName = currentUser.full_name || currentUser.username || "";

        const { data: solmanTicketsData, error: solmanError } = await supabase
          .from("solman_tickets")
          .select("*")
          .order("created_at", { ascending: false });

        if (solmanError) {
          console.error("Error fetching solman_tickets:", solmanError);
        }

        // Filter Solman tickets by requester (email or name matching current user)
        const userSolmanTickets = (solmanTicketsData || []).filter((ticket) => {
          const ticketRequesterEmail = (
            ticket.requester_email || ""
          ).toLowerCase();
          const ticketRequesterName = (
            ticket.requester_name || ""
          ).toLowerCase();
          return (
            (userEmail && ticketRequesterEmail === userEmail) ||
            (userName && ticketRequesterName === userName.toLowerCase())
          );
        });

        // Normalize Solman tickets to match ticket_details structure
        const normalizedSolmanTickets = userSolmanTickets.map((ticket) => ({
          ...ticket,
          id: ticket.id,
          name: ticket.title || ticket.name,
          content: ticket.description || ticket.content || ticket.title,
          status_id:
            ticket.status === "New"
              ? 1
              : ticket.status === "Processing"
              ? 2
              : ticket.status === "Pending"
              ? 4
              : ticket.status === "Solved"
              ? 5
              : ticket.status === "Closed"
              ? 6
              : 1,
          status_label: ticket.status || "New",
          requesttypes_id: 8, // GLPI
          requesttypes_label: "Solman",
          priority_id:
            ticket.priority === "Very High" || ticket.priority === "Critical"
              ? 5
              : ticket.priority === "High"
              ? 4
              : ticket.priority === "Medium"
              ? 3
              : ticket.priority === "Low"
              ? 2
              : ticket.priority === "Very Low"
              ? 1
              : 3,
          priority_label: ticket.priority || "Medium",
          itilcategory_label:
            ticket.category || ticket.incident_type || "Uncategorized",
          _users_id_assign: ticket.assigned_to,
          _users_requester_id: null, // Solman tickets don't have this field
          _users_requester_label:
            ticket.requester_name || ticket.requester_email || "Unknown",
          users:
            ticket.requester_name || ticket.requester_email
              ? {
                  full_name: ticket.requester_name || ticket.requester_email,
                  email: ticket.requester_email || null,
                }
              : null,
          _source: "solman",
          _is_solman: true,
        }));

        // Merge both ticket sources
        const allTickets = [
          ...(ticketDetailsData || []),
          ...normalizedSolmanTickets,
        ];

        // Sort by created_at (most recent first)
        allTickets.sort((a, b) => {
          const dateA = new Date(a.created_at);
          const dateB = new Date(b.created_at);
          return dateB - dateA;
        });

        console.log(
          "EmployeeDashboard: Loading tickets for employee (all time)"
        );
        console.log(
          `EmployeeDashboard: Found ${
            ticketDetailsData?.length || 0
          } ticket_details (filtered by requester glpi_id: ${userGlpiId}) and ${
            normalizedSolmanTickets.length
          } solman_tickets (total: ${allTickets.length} tickets)`
        );
        setTickets(allTickets);

        // Log ticket assignments for debugging
        if (allTickets.length > 0) {
          console.log("EmployeeDashboard: Ticket assignments:");
          allTickets.forEach((t) => {
            console.log(
              `  Ticket #${t.id}: ${t.name} (${t._source || "ticket_details"})`
            );
            console.log(
              `    Requester ID: ${
                t._users_requester_id || t._users_requester_label || "N/A"
              }`
            );
            console.log(
              `    Assigned to: ${t._users_id_assign || "Unassigned"}`
            );
            console.log(`    Status: ${t.status_label || t.status_id}`);
            console.log(`    Updated: ${t.updated_at || t.created_at}`);
          });
        } else {
          console.log("EmployeeDashboard: No tickets found");
        }

        if (allTickets.length === 0) {
          setError(null); // No error, just no data
        }
      } catch (err) {
        console.error("Error fetching tickets:", err);
        // Better error message extraction
        const errorMessage =
          err?.message ||
          err?.error_description ||
          err?.code ||
          JSON.stringify(err) ||
          "Unknown error";
        setError(`Failed to load tickets: ${errorMessage}`);
        // Set empty arrays instead of mock data
        setTickets([]);
        setSearchResults([]);
      } finally {
        setLoading(false);
      }
    };

    if (!currentUser) {
      console.warn(
        "User not available, skipping ticket fetch and subscriptions"
      );
      setTickets([]);
      setSearchResults([]);
      setError(null);
      setLoading(false);
      return;
    }

    // Variables to store cleanup functions
    let interval = null;
    let ticketSubscription = null;

    // Fetch tickets and set up subscriptions
    fetchTickets();

    // Auto-refresh every 30 seconds to catch reassignments and status updates
    interval = setInterval(fetchTickets, 30000);

    // Real-time subscription for ticket_details updates
    ticketSubscription = supabase
      .channel(`employee-ticket-updates`)
      .on(
        "postgres_changes",
        {
          event: "*", // Listen to ALL events (INSERT, UPDATE, DELETE)
          schema: "public",
          table: "ticket_details",
        },
        (payload) => {
          console.log(
            "EmployeeDashboard: Real-time ticket_details update detected:",
            {
              event: payload.eventType,
              ticketId: payload.new?.id || payload.old?.id,
            }
          );

          // Force immediate refresh when any change is detected
          console.log(
            "EmployeeDashboard: Refreshing tickets due to real-time update..."
          );
          fetchTickets();
        }
      )
      .subscribe();

    // Real-time subscription for solman_tickets updates
    const solmanSubscription = supabase
      .channel(`employee-solman-ticket-updates`)
      .on(
        "postgres_changes",
        {
          event: "*", // Listen to ALL events (INSERT, UPDATE, DELETE)
          schema: "public",
          table: "solman_tickets",
        },
        (payload) => {
          console.log(
            "EmployeeDashboard: Real-time solman_tickets update detected:",
            {
              event: payload.eventType,
              ticketId: payload.new?.id || payload.old?.id,
            }
          );

          // Force immediate refresh when any change is detected
          console.log(
            "EmployeeDashboard: Refreshing tickets due to Solman ticket update..."
          );
          fetchTickets();
        }
      )
      .subscribe();

    console.log(
      "EmployeeDashboard: Real-time subscription active (listening to all ticket updates)"
    );

    // Cleanup function
    return () => {
      if (interval) {
        clearInterval(interval);
      }
      if (ticketSubscription) {
        ticketSubscription.unsubscribe();
      }
    };
  }, []); // Fetch once on mount, then auto-refresh and real-time updates

  console.log("Tickets", tickets);

  const handleLogout = async () => {
    try {
      await supabase?.auth?.signOut();
    } catch (error) {
      console.error("Logout error", error);
    } finally {
      // Clear localStorage
      if (typeof window !== "undefined") {
        localStorage.clear();
      }
      router.push("/login");
    }
  };

  // Skeleton loading state with layout structure
  if (loading) {
    return (
      <div className="flex flex-1 flex-col gap-6 p-6 lg:p-8 w-full overflow-hidden bg-gradient-to-br from-gray-50 to-white">
        {/* Top row - Three smaller rectangles */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="h-48 bg-gray-200 rounded-2xl animate-pulse"></div>
          <div className="h-48 bg-gray-200 rounded-2xl animate-pulse"></div>
          <div className="h-48 bg-gray-200 rounded-2xl animate-pulse"></div>
        </div>
        {/* Large rectangle below */}
        <div className="flex-1 bg-gray-200 rounded-2xl animate-pulse"></div>
      </div>
    );
  }

  return (
    <div className="flex flex-1 flex-col gap-6 p-6 lg:p-8 w-full overflow-hidden bg-gradient-to-br from-gray-50 to-white min-h-screen">
      {/* Header Section */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            My Dashboard
          </h1>
          <p className="text-gray-600 text-sm">
            View and manage your support tickets
          </p>
        </div>
        <select
          value={statsTimeRange}
          onChange={(e) => setStatsTimeRange(e.target.value)}
          className="cursor-pointer text-gray-700 text-sm bg-white border border-gray-200 rounded-xl px-4 py-2.5 shadow-sm hover:shadow-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
        >
          <option value="all">All Time</option>
          <option value="24h">Last 24 hours</option>
          <option value="7days">Last 7 days</option>
          <option value="30days">Last 30 days</option>
        </select>
      </div>

      {/* Error Message */}
      {error && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-4 p-3 sm:p-4 bg-destructive/10 border border-destructive/20 rounded-lg sm:rounded-xl text-xs sm:text-sm text-destructive-foreground"
        >
          <strong>Error:</strong> {error}
        </motion.div>
      )}

      {/* Empty State Message */}
      {!loading && !error && tickets.length === 0 && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-4 p-4 sm:p-6 bg-muted border border-border rounded-lg sm:rounded-xl text-center"
        >
          <p className="text-foreground font-medium text-sm sm:text-base">
            No tickets found.
          </p>
          <p className="text-muted-foreground text-xs sm:text-sm mt-2">
            Try selecting a different time range or create a new ticket.
          </p>
        </motion.div>
      )}

      {/* Ticket Stats at the top */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
      >
        <TicketStats stats={stats} loading={loading} />
      </motion.div>

      {/* Analytics & Visualizations */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
      >
        <div className="mb-6">
          <h2 className="text-2xl font-bold text-gray-900 mb-2">
            Analytics & Insights
          </h2>
          <p className="text-gray-600 text-sm">
            Visual insights into your ticket data and trends
          </p>
        </div>
        <EmployeeCharts tickets={tickets} stats={stats} />
      </motion.div>
    </div>
  );
}
