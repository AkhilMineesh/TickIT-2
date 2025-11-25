"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useRouter } from "next/navigation";
import {
  Ticket,
  Clock,
  CheckCircle2,
  AlertCircle,
  User,
  Search,
  LayoutDashboard,
  ArrowRight,
  Filter,
  X,
  BookCopy,
} from "lucide-react";
import { supabase } from "@/lib/supabaseClient";
import { clearUser, getUser } from "@/lib/auth";
import EnhancedTicketDetail from "./tickets/EnhancedTicketDetail";
import NotificationBell from "./NotificationBell";

export default function SupportEmployeeDashboard() {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [myTickets, setMyTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterStatus, setFilterStatus] = useState("all"); // all, new, processing, pending, solved, closed
  const [filterSource, setFilterSource] = useState("all"); // all, chat, email, glpi
  const [filterDateRange, setFilterDateRange] = useState("all"); // all, 24h, 7days, 30days
  const [selectedTicket, setSelectedTicket] = useState(null);
  const [mounted, setMounted] = useState(false);

  // Handle client-side only operations
  useEffect(() => {
    setMounted(true);
    const currentUser = getUser();

    if (!currentUser) {
      router.push("/login");
      return;
    }

    // Verify user is a support employee
    const userRole = (currentUser.role || "").toLowerCase();
    if (userRole !== "support employee") {
      console.warn("User is not a support employee, redirecting...");
      router.push("/login");
      return;
    }

    setUser(currentUser);
  }, [router]);

  // Fetch my assigned tickets - made available as a function for manual refresh
  const fetchTickets = useCallback(async () => {
    if (!user) return;

    try {
      setLoading(true);

      const userId = user.user_id;
      const userEmail = user.email;
      const username = user.username;

      console.log(
        "SupportEmployeeDashboard: Fetching tickets for user:",
        userId
      );

      // Fetch tickets from ticket_details table assigned to this user
      // Note: _users_id_assign might be bigint (GLPI ID) or text (user_id)
      // To avoid glpi_id dependency, fetch all tickets and filter client-side
      let allTicketDetails = [];
      let ticketsError = null;
      
      try {
        const result = await supabase
          .from("ticket_details")
          .select("*")
          .order("created_at", { ascending: false });
        
        allTicketDetails = result.data || [];
        ticketsError = result.error;
      } catch (err) {
        console.error("Error fetching ticket_details:", err);
        ticketsError = err;
      }

      // Filter tickets client-side to match user_id, email, or username
      // This avoids glpi_id dependency and works with both bigint and text assignments
      const myAssignedTickets = (allTicketDetails || []).filter((ticket) => {
        const assignedTo = ticket._users_id_assign;
        // Match by user_id (string), email, or username
        // Convert to string for comparison to handle both bigint and text
        const assignedToStr = String(assignedTo || "");
        return (
          assignedToStr === String(userId) ||
          assignedToStr === String(userEmail) ||
          assignedToStr === String(username)
        );
      });

      if (ticketsError) {
        console.error("Error fetching ticket_details:", ticketsError);
        // Continue execution even if there's an error - we'll just have an empty array
      }

      // Fetch all tickets from solman_tickets table
      const { data: allSolmanTickets, error: solmanError } = await supabase
        .from("solman_tickets")
        .select("*")
        .order("created_at", { ascending: false });

      if (solmanError) {
        console.error("Error fetching solman_tickets:", solmanError);
      }

      // Filter Solman tickets by assigned_to matching current user
      // assigned_to is text, so match against user_id, email, username, or glpi_id
      const userGlpiId = user.glpi_id ? String(user.glpi_id) : null;
      const solmanTickets = (allSolmanTickets || []).filter((ticket) => {
        const assignedTo = ticket.assigned_to;
        if (!assignedTo) return false; // Skip unassigned tickets
        
        const assignedToStr = String(assignedTo).toLowerCase();
        return (
          assignedToStr === String(userId).toLowerCase() ||
          assignedToStr === String(userEmail).toLowerCase() ||
          assignedToStr === String(username).toLowerCase() ||
          (userGlpiId && assignedToStr === userGlpiId.toLowerCase())
        );
      });

      // Normalize solman tickets to match ticket_details structure
      const normalizedSolmanTickets = (solmanTickets || []).map((ticket) => ({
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
        requesttypes_id: 9, 
        requesttypes_label: "Solman",
        priority_id:
          ticket.priority === "Very High"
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
        itilcategory_label: ticket.category || "Uncategorized",
        _users_id_assign: ticket.assigned_to,
        _users_requester_label:
          ticket.requester_name || ticket.requester_email || "Unknown",
        users:
          ticket.requester_name || ticket.requester_email
            ? {
                full_name: ticket.requester_name || ticket.requester_email,
                email: ticket.requester_email || null,
              }
            : null,
      }));

      // Merge both ticket sources
      const allTickets = [
        ...(myAssignedTickets || []),
        ...normalizedSolmanTickets,
      ];

      // Sort by created_at (most recent first)
      allTickets.sort((a, b) => {
        const dateA = new Date(a.created_at);
        const dateB = new Date(b.created_at);
        return dateB - dateA;
      });

      setMyTickets(allTickets);
      console.log(
        `SupportEmployeeDashboard: Loaded ${
          myAssignedTickets?.length || 0
        } ticket_details (assigned to user) and ${
          normalizedSolmanTickets.length
        } solman_tickets (assigned to user, filtered from ${allSolmanTickets?.length || 0} total) (total: ${allTickets.length} tickets)`
      );
    } catch (error) {
      console.error("Error:", error);
      setMyTickets([]);
    } finally {
      setLoading(false);
    }
  }, [user, supabase]);

  // Set up auto-refresh and real-time subscriptions
  useEffect(() => {
    if (!mounted || !user) {
      return;
    }

    // Initial fetch
    fetchTickets();

    // Auto-refresh every 30 seconds
    const interval = setInterval(fetchTickets, 30000);

    // Real-time subscription for ticket_details updates
    // Listen to all events (*) to catch INSERT, UPDATE, DELETE
    const ticketDetailsSubscription = supabase
      .channel(`ticket-details-updates-${user.user_id}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "ticket_details",
          filter: `_users_id_assign=eq.${user.user_id}`,
        },
        (payload) => {
          console.log("Ticket details updated (real-time):", payload);
          fetchTickets();
        }
      )
      .subscribe();

    // Real-time subscription for solman_tickets updates
    // Since assigned_to is text and might match user_id, email, username, or glpi_id,
    // we listen to all changes and filter client-side in fetchTickets
    const solmanSubscription = supabase
      .channel(`solman-tickets-updates-${user.user_id}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "solman_tickets",
        },
        (payload) => {
          // Listen to all Solman ticket changes and refresh (fetchTickets will filter by assignment)
          console.log("Solman ticket updated (real-time):", payload);
          fetchTickets();
        }
      )
      .subscribe();

    return () => {
      clearInterval(interval);
      ticketDetailsSubscription.unsubscribe();
      solmanSubscription.unsubscribe();
    };
  }, [mounted, user, fetchTickets]);

  // Filter tickets
  const filteredTickets = useMemo(() => {
    let filtered = myTickets;

    // Filter by date range
    if (filterDateRange !== "all") {
      const now = new Date();
      let startDate = new Date();

      switch (filterDateRange) {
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

      filtered = filtered.filter((ticket) => {
        const ticketDate = new Date(ticket.created_at);
        return ticketDate >= startDate;
      });
    }

    // Filter by status
    if (filterStatus !== "all") {
      const statusMap = {
        new: [1],
        processing: [2],
        pending: [4],
        solved: [5],
        closed: [6],
      };
      if (statusMap[filterStatus]) {
        filtered = filtered.filter((t) =>
          statusMap[filterStatus].includes(t.status_id)
        );
      }
    }

    // Filter by source
    if (filterSource !== "all") {
      const sourceMap = {
        chat: 7,
        email: 2,
        glpi: 8,
        solman: 9,
      };
      if (sourceMap[filterSource]) {
        filtered = filtered.filter(
          (t) => t.requesttypes_id === sourceMap[filterSource]
        );
      }
    }

    // Filter by search term
    if (searchTerm.trim()) {
      const searchLower = searchTerm.toLowerCase().trim();
      filtered = filtered.filter(
        (t) =>
          t.name?.toLowerCase().includes(searchLower) ||
          t.id?.toString().includes(searchLower) ||
          t.content?.toLowerCase().includes(searchLower)
      );
    }

    return filtered;
  }, [myTickets, filterStatus, filterSource, filterDateRange, searchTerm]);

  // Calculate stats
  const stats = useMemo(() => {
    return myTickets.reduce(
      (acc, t) => {
        acc.total++;
        if (t.status_id === 1) acc.new++;
        else if (t.status_id === 2) acc.processing++;
        else if (t.status_id === 4) acc.pending++;
        else if (t.status_id === 5) acc.solved++;
        else if (t.status_id === 6) acc.closed++;
        return acc;
      },
      { total: 0, new: 0, processing: 0, pending: 0, solved: 0, closed: 0 }
    );
  }, [myTickets]);

  const handleTicketClick = useCallback((ticket) => {
    setSelectedTicket(ticket);
  }, []);

  const handleCloseOverlay = useCallback(() => {
    setSelectedTicket(null);
  }, []);

  const getStatusColor = (statusId) => {
    const colors = {
      1: "bg-blue-100 text-blue-700", // New
      2: "bg-yellow-100 text-yellow-700", // Processing
      3: "bg-purple-100 text-purple-700", // Planned
      4: "bg-orange-100 text-orange-700", // Pending
      5: "bg-green-100 text-green-700", // Solved
      6: "bg-gray-100 text-gray-700", // Closed
    };
    return colors[statusId] || "bg-gray-100 text-gray-700";
  };

  const getSourceLabel = (requesttypesId) => {
    // Check if this is a Solman ticket first
    const sources = {
      2: "Email",
      7: "Chat",
      8: "GLPI",
      9: "Solman",
    };
    return sources[requesttypesId] || "Unknown";
  };

  if (!mounted) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 via-blue-50/30 to-indigo-50/20">
        <div className="text-center">
          <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-blue-600 border-r-transparent"></div>
          <p className="mt-4 text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }
  console.log(myTickets);
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/30 to-indigo-50/20">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">
                Support Dashboard
              </h1>
              <p className="text-sm text-gray-600 mt-1">
                Welcome, {user?.full_name || user?.email || "User"} | Viewing
                all assigned tickets (Regular + SAP)
              </p>
            </div>
            <div className="flex items-center gap-4">
              {/* Knowledge Base Link */}
              <button
                onClick={() => router.push("/kb")}
                className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
              >
                <BookCopy className="w-4 h-4" />
                Knowledge Base
              </button>
              {/* Notification Bell for SLA breaches */}
              {user?.user_id && <NotificationBell userId={user.user_id} />}
              <button
                onClick={() => {
                  clearUser();
                  router.push("/login");
                }}
                className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Stats Cards */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 mb-6">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white rounded-lg shadow-sm p-4 border border-gray-200"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Total</p>
                <p className="text-2xl font-bold text-gray-900">
                  {stats.total}
                </p>
              </div>
              <Ticket className="w-8 h-8 text-gray-400" />
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="bg-white rounded-lg shadow-sm p-4 border border-gray-200"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">New</p>
                <p className="text-2xl font-bold text-blue-600">{stats.new}</p>
              </div>
              <AlertCircle className="w-8 h-8 text-blue-400" />
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="bg-white rounded-lg shadow-sm p-4 border border-gray-200"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Processing</p>
                <p className="text-2xl font-bold text-yellow-600">
                  {stats.processing}
                </p>
              </div>
              <Clock className="w-8 h-8 text-yellow-400" />
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="bg-white rounded-lg shadow-sm p-4 border border-gray-200"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Pending</p>
                <p className="text-2xl font-bold text-orange-600">
                  {stats.pending}
                </p>
              </div>
              <Clock className="w-8 h-8 text-orange-400" />
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="bg-white rounded-lg shadow-sm p-4 border border-gray-200"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Solved</p>
                <p className="text-2xl font-bold text-green-600">
                  {stats.solved}
                </p>
              </div>
              <CheckCircle2 className="w-8 h-8 text-green-400" />
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
            className="bg-white rounded-lg shadow-sm p-4 border border-gray-200"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Closed</p>
                <p className="text-2xl font-bold text-gray-600">
                  {stats.closed}
                </p>
              </div>
              <CheckCircle2 className="w-8 h-8 text-gray-400" />
            </div>
          </motion.div>
        </div>

        {/* Filters and Search */}
        <div className="bg-white rounded-lg shadow-sm p-4 mb-6 border border-gray-200">
          <div className="flex flex-col md:flex-row gap-4">
            {/* Search */}
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search tickets..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-black"
                />
              </div>
            </div>

            {/* Filters */}
            <div className="flex gap-2">
              {/* Date Range Filter */}
              <select
                value={filterDateRange}
                onChange={(e) => setFilterDateRange(e.target.value)}
                className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-black"
              >
                <option value="all">All Time</option>
                <option value="24h">Last 24 hours</option>
                <option value="7days">Last 7 days</option>
                <option value="30days">Last 30 days</option>
              </select>

              {/* Status Filter */}
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-black"
              >
                <option value="all">All Status</option>
                <option value="new">New</option>
                <option value="processing">Processing</option>
                <option value="pending">Pending</option>
                <option value="solved">Solved</option>
                <option value="closed">Closed</option>
              </select>

              {/* Source Filter */}
              <select
                value={filterSource}
                onChange={(e) => setFilterSource(e.target.value)}
                className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-black"
              >
                <option value="all">All Sources</option>
                <option value="chat">Chat</option>
                <option value="email">Email</option>
                <option value="glpi">GLPI</option>
              </select>
            </div>
          </div>
        </div>

        {/* Tickets List */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200">
          {loading ? (
            <div className="p-8 text-center">
              <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-blue-600 border-r-transparent"></div>
              <p className="mt-4 text-gray-600">Loading tickets...</p>
            </div>
          ) : filteredTickets.length === 0 ? (
            <div className="p-8 text-center">
              <Ticket className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-600">
                {myTickets.length === 0
                  ? "No tickets assigned to you yet."
                  : "No tickets match your filters."}
              </p>
            </div>
          ) : (
            <div className="divide-y divide-gray-200">
              {filteredTickets.map((ticket) => (
                <motion.div
                  key={ticket.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="p-4 hover:bg-gray-50 cursor-pointer transition-colors"
                  onClick={() => handleTicketClick(ticket)}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <h3 className="text-lg font-semibold text-gray-900">
                          #{ticket.id} - {ticket.name}
                        </h3>
                        <span
                          className={`px-2 py-1 text-xs font-medium rounded-full ${getStatusColor(
                            ticket.status_id
                          )}`}
                        >
                          {ticket.status_label || "Unknown"}
                        </span>
                        <span className="px-2 py-1 text-xs font-medium rounded-full bg-gray-100 text-gray-700">
                          {getSourceLabel(ticket.requesttypes_id, ticket)}
                        </span>
                      </div>
                      <p className="text-sm text-gray-600 line-clamp-2">
                        {ticket.content}
                      </p>
                      <div className="flex items-center gap-4 mt-2 text-xs text-gray-500">
                        <span>
                          Created:{" "}
                          {new Date(ticket.created_at).toLocaleDateString()}
                        </span>
                        {ticket.users && (
                          <span>
                            Requester:{" "}
                            {ticket.users.full_name || ticket.users.email}
                          </span>
                        )}
                      </div>
                    </div>
                    <ArrowRight className="w-5 h-5 text-gray-400 flex-shrink-0 ml-4" />
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Ticket Detail Overlay */}
      <AnimatePresence>
        {selectedTicket && (
          <EnhancedTicketDetail
            ticket={selectedTicket}
            onClose={handleCloseOverlay}
            source={
              selectedTicket?.requesttypes_label
            }
          />
        )}
      </AnimatePresence>
    </div>
  );
}
