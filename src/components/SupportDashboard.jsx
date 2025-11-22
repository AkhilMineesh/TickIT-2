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
  LayoutDashboard,
  ArrowRight,
} from "lucide-react";
import { supabase } from "@/lib/supabaseClient";
import { clearUser, getUser } from "@/lib/auth";

export default function SupportDashboard() {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [myTickets, setMyTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterSource, setFilterSource] = useState("all"); // all, chat, email, glpi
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

  // Fetch my assigned tickets
  useEffect(() => {
    if (!mounted || !user) {
      return;
    }

    const fetchTickets = async () => {
      try {
        setLoading(true);

        // Get my assigned tickets (all active statuses)
        // Use user_id as primary (tickets are assigned to user_id, not glpi_id)
        const userId = user.user_id;

        console.log("SupportDashboard: Fetching tickets for user:", userId);
        console.log("SupportDashboard: User object:", {
          user_id: user.user_id,
          email: user.email,
          role: user.role,
        });

        const myTicketsQuery = supabase
          .from("ticket_details")
          .select(
            `
            *,
            users: _users_requester_id ( full_name, email )
          `
          )
          .eq("_users_id_assign", userId) // Use user_id (primary identifier)
          .in("status_id", [2, 3, 4, 5]) // Processing, Planned, Pending, Solved (exclude Closed)
          .order("created_at", { ascending: false });

        const { data: myAssignedTickets, error: ticketsError } =
          await myTicketsQuery;

        console.log("SupportDashboard: Query result:", {
          ticketsFound: myAssignedTickets?.length || 0,
          error: ticketsError?.message,
          userId: userId,
        });

        // Also check all tickets assigned to this user (regardless of status) for debugging
        const { data: allAssignedTickets } = await supabase
          .from("ticket_details")
          .select("id, name, status_id, status_label, _users_id_assign")
          .eq("_users_id_assign", userId);

        console.log(
          "SupportDashboard: All tickets assigned (any status):",
          allAssignedTickets?.length || 0
        );
        if (allAssignedTickets && allAssignedTickets.length > 0) {
          allAssignedTickets.forEach((t) => {
            console.log(
              `  - Ticket #${t.id}: ${t.name} - Status: ${t.status_label} (${t.status_id})`
            );
          });
        }

        if (ticketsError) {
          // If error is about missing column, return empty array
          if (
            ticketsError.code === "42703" ||
            ticketsError.message?.includes("column") ||
            ticketsError.message?.includes("_users_id_assign")
          ) {
            console.warn(
              "_users_id_assign column not found. No assigned tickets available."
            );
            setMyTickets([]);
          } else {
            console.error(
              "Error fetching my tickets:",
              ticketsError.message || ticketsError.code
            );
            setMyTickets([]);
          }
        } else {
          setMyTickets(myAssignedTickets || []);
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

    // Real-time subscription for ticket updates (reassignments, status changes)
    const ticketSubscription = supabase
      .channel(`ticket-updates-${user.user_id}`)
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "ticket_details",
          filter: `_users_id_assign=eq.${user.user_id}`,
        },
        (payload) => {
          console.log("Ticket updated (real-time):", payload);
          // Refresh tickets when a ticket assigned to this user is updated
          fetchTickets();
        }
      )
      .subscribe();

    return () => {
      clearInterval(interval);
      ticketSubscription.unsubscribe();
    };
  }, [mounted, user, filterSource, searchTerm]);

  // Filter tickets
  const filteredTickets = useMemo(() => {
    let filtered = myTickets;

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
  }, [myTickets, filterSource, searchTerm]);

  // Update ticket status
  const handleUpdateStatus = async (ticketId, newStatusId) => {
    try {
      const response = await fetch("/api/tickets/update-status", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ticket_id: ticketId,
          status_id: newStatusId,
          user_id: user.user_id, // Use user_id (not glpi_id) for consistency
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
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold bg-gradient-to-br from-gray-900 to-gray-700 bg-clip-text text-transparent mb-2">
                Support Team Dashboard
              </h1>
              <p className="text-gray-600">
                Welcome, {user.full_name || "Support Team Member"}
              </p>
            </div>
            {/* Navigation to Admin Dashboard (for team heads) */}
            {user?.is_team_head && (
              <button
                onClick={() => router.push("/admin")}
                className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium text-sm shadow-md"
              >
                <LayoutDashboard className="w-4 h-4" />
                Team Overview
                <ArrowRight className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* My Tickets Header */}
        <div className="mb-4">
          <h2 className="text-xl font-semibold text-gray-800">
            My Tickets ({myTickets.length})
          </h2>
          <p className="text-sm text-gray-600 mt-1">
            Tickets assigned to you by the system
          </p>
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
                    <select
                      data-ticket-id={ticket.id}
                      onChange={(e) =>
                        handleUpdateStatus(ticket.id, parseInt(e.target.value))
                      }
                      value={ticket.status_id}
                      className="px-3 py-2 border border-gray-200 rounded-lg text-sm text-black focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value={2}>Processing</option>
                      <option value={3}>Planned</option>
                      <option value={4}>Pending</option>
                      <option value={5}>Solved</option>
                      <option value={6}>Closed</option>
                    </select>
                    <p className="text-xs text-gray-500 text-center">
                      Update Status
                    </p>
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
