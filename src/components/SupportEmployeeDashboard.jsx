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
  RefreshCw,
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
  const [selectedTicket, setSelectedTicket] = useState(null);
  const [mounted, setMounted] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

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
      setRefreshing(true);

      const userId = user.user_id;

      console.log(
        "SupportEmployeeDashboard: Fetching tickets for user:",
        userId
      );

      // Support Dashboard fetches from BOTH ticket_details AND solman_tickets tables
      // Support employees can view ALL their assigned tickets (regular + SAP)

      // Fetch from ticket_details (regular tickets)
      const { data: ticketDetailsTickets, error: ticketDetailsError } =
        await supabase
          .from("ticket_details")
          .select(
            `
            *,
            users: _users_requester_id ( full_name, email )
          `
          )
          .eq("_users_id_assign", userId)
          .order("created_at", { ascending: false });

      // Fetch from solman_tickets (SAP tickets - assigned_to is text field containing user_id)
      const { data: solmanTickets, error: solmanError } = await supabase
        .from("solman_tickets")
        .select("*")
        .eq("assigned_to", userId) // assigned_to is text field with user_id
        .order("created_at", { ascending: false });

      // Combine and normalize tickets from both tables
      let myAssignedTickets = [];

      // Add regular tickets from ticket_details
      if (ticketDetailsTickets) {
        myAssignedTickets.push(
          ...ticketDetailsTickets.map((t) => ({
            ...t,
            _source: "ticket_details",
          }))
        );
      }

      // Add and normalize SAP tickets from solman_tickets
      if (solmanTickets) {
        const normalizedSolman = solmanTickets.map((ticket) => ({
          ...ticket,
          id: ticket.id,
          name: ticket.title,
          content: ticket.description,
          status_id:
            ticket.status === "New"
              ? 1
              : ticket.status === "Processing"
              ? 2
              : ticket.status === "Planned"
              ? 3
              : ticket.status === "Pending"
              ? 4
              : ticket.status === "Solved"
              ? 5
              : ticket.status === "Closed"
              ? 6
              : 1,
          status_label: ticket.status,
          priority_label: ticket.priority,
          itilcategory_label: ticket.incident_type || ticket.category,
          _users_id_assign: ticket.assigned_to, // Map assigned_to to _users_id_assign for consistency
          _users_requester_id: ticket.requester_email, // Map requester_email
          requesttypes_id: 7, // Chat (SAP tickets from chatbot)
          requesttypes_label: "Chat",
          created_at: ticket.created_at,
          updated_at: ticket.updated_at,
          _source: "solman_tickets", // Mark as solman ticket
        }));
        myAssignedTickets.push(...normalizedSolman);
      }

      // Sort by created_at (most recent first)
      myAssignedTickets.sort((a, b) => {
        const dateA = new Date(a.created_at);
        const dateB = new Date(b.created_at);
        return dateB - dateA;
      });

      const ticketsError = ticketDetailsError || solmanError;

      if (ticketsError) {
        console.error("Error fetching my tickets:", ticketsError);
        // Don't fail completely if one table has error
        if (ticketDetailsError && solmanError) {
          setMyTickets([]);
        } else {
          setMyTickets(myAssignedTickets || []);
        }
      } else {
        setMyTickets(myAssignedTickets || []);
        console.log(
          `SupportEmployeeDashboard: Loaded ${
            myAssignedTickets?.length || 0
          } assigned tickets (${
            ticketDetailsTickets?.length || 0
          } from ticket_details, ${
            solmanTickets?.length || 0
          } from solman_tickets)`
        );
      }
    } catch (error) {
      console.error("Error:", error);
      setMyTickets([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [user]);

  // Set up auto-refresh and real-time subscriptions
  useEffect(() => {
    if (!mounted || !user) {
      return;
    }

    // Initial fetch
    fetchTickets();

    // Auto-refresh every 15 seconds (more frequent for better updates)
    const interval = setInterval(fetchTickets, 15000);

    // Real-time subscription for ALL tickets (both ticket_details and solman_tickets)
    // Support Dashboard shows all assigned tickets, so we listen to both tables
    const ticketSubscription = supabase
      .channel(`ticket-updates-${user.user_id}`)
      // Listen to ticket_details table (regular tickets)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "ticket_details",
          filter: `_users_id_assign=eq.${user.user_id}`,
        },
        (payload) => {
          console.log(
            "🆕 New ticket assigned (ticket_details INSERT):",
            payload
          );
          fetchTickets();
        }
      )
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "ticket_details",
        },
        (payload) => {
          const newAssignee = payload.new?._users_id_assign;
          const oldAssignee = payload.old?._users_id_assign;

          if (newAssignee === user.user_id && oldAssignee !== user.user_id) {
            console.log(
              "✅ Ticket assigned/reassigned to me (ticket_details):",
              payload
            );
            fetchTickets();
          } else if (newAssignee === user.user_id) {
            console.log("🔄 My ticket updated (ticket_details):", payload);
            fetchTickets();
          }
        }
      )
      // Listen to solman_tickets table (SAP tickets)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "solman_tickets",
          filter: `assigned_to=eq.${user.user_id}`,
        },
        (payload) => {
          console.log(
            "🆕 New SAP ticket assigned (solman_tickets INSERT):",
            payload
          );
          fetchTickets();
        }
      )
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "solman_tickets",
        },
        (payload) => {
          const newAssignee = payload.new?.assigned_to;
          const oldAssignee = payload.old?.assigned_to;

          if (newAssignee === user.user_id && oldAssignee !== user.user_id) {
            console.log(
              "✅ SAP ticket assigned/reassigned to me (solman_tickets):",
              payload
            );
            fetchTickets();
          } else if (newAssignee === user.user_id) {
            console.log("🔄 My SAP ticket updated (solman_tickets):", payload);
            fetchTickets();
          }
        }
      )
      .subscribe();

    return () => {
      clearInterval(interval);
      ticketSubscription.unsubscribe();
    };
  }, [mounted, user, fetchTickets]);

  // Filter tickets
  const filteredTickets = useMemo(() => {
    let filtered = myTickets;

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
  }, [myTickets, filterStatus, filterSource, searchTerm]);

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
    const sources = {
      2: "Email",
      7: "Chat",
      8: "GLPI",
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

            {/* Manual Refresh Button */}
            <button
              onClick={fetchTickets}
              disabled={refreshing}
              className="flex items-center gap-2 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed text-black"
              title="Refresh tickets"
            >
              <RefreshCw
                className={`w-5 h-5 ${refreshing ? "animate-spin" : ""}`}
              />
              {refreshing ? "Refreshing..." : "Refresh"}
            </button>

            {/* Status Filter */}
            <div className="flex gap-2">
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
                          {getSourceLabel(ticket.requesttypes_id)}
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
          />
        )}
      </AnimatePresence>
    </div>
  );
}
