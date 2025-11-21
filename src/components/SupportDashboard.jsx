"use client";

import { useState, useEffect, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useRouter } from "next/navigation";
import {
  Ticket,
  Clock,
  CheckCircle2,
  AlertCircle,
  User,
  Search,
} from "lucide-react";
import { supabase } from "@/lib/supabaseClient";
import { clearUser, getUser } from "@/lib/auth";

export default function SupportDashboard() {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [tickets, setTickets] = useState([]);
  const [myTickets, setMyTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterSource, setFilterSource] = useState("all"); // all, chat, email, glpi
  const [activeTab, setActiveTab] = useState("available"); // available, my-tickets
  const [mounted, setMounted] = useState(false);

  // Handle client-side only operations
  useEffect(() => {
    setMounted(true);
    const currentUser = getUser();
    setUser(currentUser);

    if (!currentUser) {
      router.push("/login");
      return;
    }
  }, [router]);

  // Fetch available tickets (unclaimed, especially from chat)
  useEffect(() => {
    if (!mounted || !user) {
      return;
    }

    const fetchTickets = async () => {
      try {
        setLoading(true);

        // Get available tickets (unclaimed, status = New)
        // Prioritize chat tickets (requesttypes_id = 7)
        // Note: If _users_id_assign column doesn't exist, filter by status only
        const availableQuery = supabase
          .from("ticket_details")
          .select(
            `
            *,
            users: _users_requester_id ( full_name, email )
          `
          )
          .eq("status_id", 1) // New status
          .is("_users_id_assign", null) // Not assigned
          .order("requesttypes_id", { ascending: false }) // Chat tickets first (7 > 2 > 8)
          .order("created_at", { ascending: false });

        const { data: availableTickets, error: availableError } =
          await availableQuery;

        if (availableError) {
          // If error is about missing column, filter client-side
          if (
            availableError.code === "42703" ||
            availableError.message?.includes("column") ||
            availableError.message?.includes("_users_id_assign")
          ) {
            console.warn(
              "_users_id_assign column not found. Please run migration 004_add_user_assignment_to_tickets.sql"
            );
            // Get all new tickets and filter client-side
            const { data: allNewTickets } = await supabase
              .from("ticket_details")
              .select(
                `
                *,
                users: _users_requester_id ( full_name, email )
              `
              )
              .eq("status_id", 1)
              .order("requesttypes_id", { ascending: false })
              .order("created_at", { ascending: false });

            // Filter client-side (all tickets are unassigned if column doesn't exist)
            setTickets(
              (allNewTickets || []).filter((t) => !t._users_id_assign)
            );
          } else {
            console.error(
              "Error fetching available tickets:",
              availableError.message || availableError.code
            );
            setTickets([]);
          }
        } else {
          setTickets(availableTickets || []);
        }

        // Get my claimed tickets
        const claimedQuery = supabase
          .from("ticket_details")
          .select(
            `
            *,
            users: _users_requester_id ( full_name, email )
          `
          )
          .eq("_users_id_assign", user.glpi_id || user.user_id)
          .in("status_id", [2, 3, 4]) // Processing, Planned, Pending
          .order("created_at", { ascending: false });

        const { data: claimedTickets, error: claimedError } =
          await claimedQuery;

        if (claimedError) {
          // If error is about missing column, return empty array
          if (
            claimedError.code === "42703" ||
            claimedError.message?.includes("column") ||
            claimedError.message?.includes("_users_id_assign")
          ) {
            console.warn(
              "_users_id_assign column not found. No assigned tickets available."
            );
            setMyTickets([]);
          } else {
            console.error(
              "Error fetching my tickets:",
              claimedError.message || claimedError.code
            );
            setMyTickets([]);
          }
        } else {
          setMyTickets(claimedTickets || []);
        }
      } catch (error) {
        console.error("Error:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchTickets();

    // Auto-refresh every 30 seconds
    const interval = setInterval(fetchTickets, 30000);
    return () => clearInterval(interval);
  }, [mounted, user, router]);

  // Filter tickets
  const filteredTickets = useMemo(() => {
    const ticketsToFilter = activeTab === "available" ? tickets : myTickets;
    let filtered = ticketsToFilter;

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
  }, [tickets, myTickets, activeTab, filterSource, searchTerm]);

  // Claim ticket
  const handleClaimTicket = async (ticketId) => {
    try {
      const response = await fetch("/api/tickets/claim", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ticket_id: ticketId,
          user_id: user.glpi_id || user.user_id,
        }),
      });

      const data = await response.json();

      if (data.success) {
        // Refresh tickets
        window.location.reload();
      } else {
        alert(data.error || "Failed to claim ticket");
      }
    } catch (error) {
      console.error("Error claiming ticket:", error);
      alert("Failed to claim ticket");
    }
  };

  // Update ticket status
  const handleUpdateStatus = async (ticketId, newStatusId) => {
    try {
      const response = await fetch("/api/tickets/update-status", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ticket_id: ticketId,
          status_id: newStatusId,
          user_id: user.glpi_id || user.user_id,
        }),
      });

      const data = await response.json();

      if (data.success) {
        // Refresh tickets
        window.location.reload();
      } else {
        alert(data.error || "Failed to update ticket status");
      }
    } catch (error) {
      console.error("Error updating status:", error);
      alert("Failed to update ticket status");
    }
  };

  // Don't render until mounted (prevents hydration mismatch)
  if (!mounted || !user) {
    return (
      <div className="w-full mx-auto min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/30 to-indigo-50/20 flex items-center justify-center">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
          <p className="mt-2 text-gray-500">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full mx-auto min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/30 to-indigo-50/20">
      <div className="w-full mx-auto px-4 py-6">
        {/* Header */}
        <div className="mb-6">
          <h1 className="text-3xl font-bold bg-gradient-to-br from-gray-900 to-gray-700 bg-clip-text text-transparent mb-2">
            Support Team Dashboard
          </h1>
          <p className="text-gray-600">
            Welcome, {user.full_name || "Support Team Member"}
          </p>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 mb-4 border-b border-gray-200">
          <button
            onClick={() => setActiveTab("available")}
            className={`px-4 py-2 font-medium transition-colors ${
              activeTab === "available"
                ? "border-b-2 border-blue-500 text-blue-600"
                : "text-gray-600 hover:text-gray-900"
            }`}
          >
            Available Tickets ({tickets.length})
          </button>
          <button
            onClick={() => setActiveTab("my-tickets")}
            className={`px-4 py-2 font-medium transition-colors ${
              activeTab === "my-tickets"
                ? "border-b-2 border-blue-500 text-blue-600"
                : "text-gray-600 hover:text-gray-900"
            }`}
          >
            My Tickets ({myTickets.length})
          </button>
        </div>

        {/* Filters */}
        <div className="mb-4 space-y-3">
          <div className="flex flex-wrap gap-2 items-center">
            <span className="text-sm font-medium text-gray-700">Source:</span>
            {["all", "chat", "email", "glpi"].map((source) => (
              <button
                key={source}
                onClick={() => setFilterSource(source)}
                className={`px-3 py-1 rounded-lg text-sm font-medium transition-all ${
                  filterSource === source
                    ? "bg-blue-500 text-white shadow-md"
                    : "bg-white border border-gray-200 text-black hover:shadow-md"
                }`}
              >
                {source.charAt(0).toUpperCase() + source.slice(1)}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <Search className="w-5 h-5 text-gray-400" />
            <input
              type="text"
              placeholder="Search tickets..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="flex-1 px-3 py-2 border border-gray-200 rounded-lg text-sm text-black focus:outline-none focus:ring-2 focus:ring-blue-500 placeholder:text-gray-400"
            />
          </div>
        </div>

        {/* Tickets List */}
        {loading ? (
          <div className="text-center py-12">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
            <p className="mt-2 text-gray-500">Loading tickets...</p>
          </div>
        ) : filteredTickets.length === 0 ? (
          <div className="text-center py-12 bg-white/70 backdrop-blur rounded-xl border border-gray-200">
            <p className="text-gray-500">No tickets found</p>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredTickets.map((ticket) => (
              <motion.div
                key={ticket.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-white/80 backdrop-blur-xl rounded-xl border border-gray-200 shadow-md p-4 hover:shadow-lg transition-shadow"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <span className="font-semibold text-gray-900">
                        #{ticket.id}
                      </span>
                      <span className="px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-700">
                        {ticket.status_label || "New"}
                      </span>
                      {ticket.requesttypes_id === 7 && (
                        <span className="px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-700">
                          Chat
                        </span>
                      )}
                    </div>
                    <h3 className="font-semibold text-gray-900 mb-1">
                      {ticket.name}
                    </h3>
                    <p className="text-sm text-gray-600 line-clamp-2 mb-2">
                      {ticket.content}
                    </p>
                    <div className="flex items-center gap-4 text-xs text-gray-500">
                      <span>
                        Requester: {ticket.users?.full_name || "Unknown"}
                      </span>
                      <span>Priority: {ticket.priority_label || "Medium"}</span>
                      <span>
                        Created:{" "}
                        {mounted
                          ? new Date(ticket.created_at).toLocaleString()
                          : new Date(ticket.created_at)
                              .toISOString()
                              .split("T")[0]}
                      </span>
                      {ticket.requesttypes_id === 7 && (
                        <span className="px-2 py-1 rounded bg-yellow-100 text-yellow-700 font-medium">
                          ⚡ Chat Ticket
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-col gap-2">
                    {activeTab === "available" ? (
                      <button
                        onClick={() => handleClaimTicket(ticket.id)}
                        className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors font-medium text-sm"
                      >
                        Claim Ticket
                      </button>
                    ) : (
                      <div className="flex flex-col gap-2">
                        <select
                          onChange={(e) =>
                            handleUpdateStatus(
                              ticket.id,
                              parseInt(e.target.value)
                            )
                          }
                          value={ticket.status_id}
                          className="px-3 py-2 border border-gray-200 rounded-lg text-sm text-black focus:outline-none focus:ring-2 focus:ring-blue-500"
                        >
                          <option value={2}>Processing</option>
                          <option value={4}>Pending</option>
                          <option value={5}>Solved</option>
                          <option value={6}>Closed</option>
                        </select>
                        <p className="text-xs text-gray-500 text-center">
                          Update Status
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
