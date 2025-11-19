"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useRouter } from "next/navigation";
import TicketStats from "./dashboard/TicketStats";
import SearchOptions from "./dashboard/SearchOptions";
import TicketOverlay from "./dashboard/TicketOverlay";
import { supabase } from "@/lib/supabaseClient";
import { clearUser, getUser } from '@/lib/auth'

/**
 * NOTE:
 * - UI (structure & classNames) preserved exactly.
 * - Internal improvements: useMemo/useCallback, helper utilities, safer guards,
 *   reduced recomputation, clearer variable names.
 */

const user = getUser() 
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
    ? "bg-red-100 text-red-700"
    : urgency >= 3
    ? "bg-orange-100 text-orange-700"
    : "bg-green-100 text-green-700";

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

  // Search results shown in list - initialized from tickets
  const [searchResults, setSearchResults] = useState([]);

  // Selected ticket for overlay
  const [selectedTicket, setSelectedTicket] = useState(null);

  // Time range filter
  const [timeRange, setTimeRange] = useState("7days"); // '24h', '7days', '30days'

  /* -----------------------------
     Derived stats (memoized to avoid recompute on every render)
     ----------------------------- */
  const stats = useMemo(() => {
    return tickets.reduce(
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
        } else if (
          normalizedStatus.includes("closed")
        ) {
          acc.closed++;
        }
        else if (normalizedStatus.includes("pending"))
        {
          acc.pending++;
        }
        return acc;
      },
      { open: 0, inProgress: 0, pending: 0, resolved: 0, closed: 0, total: 0 }
    );
  }, [tickets]);

  /* -----------------------------
     recentTickets derived (memoized)
     - preserves original "last 4" behavior (slice 0..4)
     ----------------------------- */
  const recentTickets = useMemo(() => {
    return tickets.slice(0, 4);
  }, [tickets]);

  /* -----------------------------
     Fetch tickets from Supabase database
     - loads tickets on component mount
     - handles loading and error states
     ----------------------------- */
  useEffect(() => {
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

        // Calculate date range based on timeRange filter
        const now = new Date();
        let startDate = new Date();
        switch (timeRange) {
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

        // Fetch tickets from Supabase
        const { data, error: fetchError } = await supabase
          .from("ticket_details")
          .select(`
            *,
            users:users!ticket_details_requester_fkey (
              user_id,
              username,
              email,
              full_name,
              glpi_id
            )
          `)
          .eq("_users_requester_id", user.glpi_id)
          .gte("created_at", startDate.toISOString())
          .order("created_at", { ascending: false });



        if (fetchError) {
          throw fetchError;
        }

        // Set tickets and search results
        const fetchedTickets = data || [];
        setTickets(fetchedTickets);
        setSearchResults(fetchedTickets);

        if (fetchedTickets.length === 0) {
          setError(null); // No error, just no data
        }
      } catch (err) {
        console.error("Error fetching tickets:", err);
        setError(`Failed to load tickets: ${err.message || "Unknown error"}`);
        // Set empty arrays instead of mock data
        setTickets([]);
        setSearchResults([]);
      } finally {
        setLoading(false);
      }
    };

    fetchTickets();
  }, [timeRange]); // Re-fetch when time range changes

  /* -----------------------------
     Search handler (useCallback)
     - optimized and clearer than many if/else chains
     ----------------------------- */
     const handleSearch = useCallback(
      (searchType, query = "") => {
        setLoading(true);
    
        if (!tickets || tickets.length === 0) {
          setSearchResults([]);
          setLoading(false);
          return;
        }
    
        const q = (query || "").trim().toLowerCase();
    
        let results = tickets;
    
        if (searchType === "all") {
          results = tickets;
        } else if (searchType === "status") {
          if (q === "") {
            results = tickets;
          } else {
            results = tickets.filter((t) => {
              const status = t.status_label || t.status || "";
              const normalizedStatus = status.toLowerCase();
              
              // Handle multiple possible status values for each filter
              if (q === "new" || q === "open") {
                return normalizedStatus.includes("new") || normalizedStatus.includes("open");
              } else if (q === "in progress") {
                return normalizedStatus.includes("progress") || 
                       normalizedStatus.includes("processing") || 
                       normalizedStatus.includes("assigned") || 
                       normalizedStatus.includes("planned");
              } else if (q === "solved" || q === "resolved") {
                return normalizedStatus.includes("solved") || normalizedStatus.includes("resolved");
              } else if (q === "closed") {
                return normalizedStatus.includes("closed");
              } else {
                return normalizedStatus === q;
              }
            });
          }
        } else if (q !== "") {
          // Your existing search logic for title, category, requester
          const matchers = {
            title: (t) => t.name?.toLowerCase().includes(q),
            category: (t) => {
              const category = t.itilcategory_label || t.category || "";
              return category.toLowerCase().includes(q);
            },
            requester: (t) => {
              const requester = t._users_requester_label || t.requester || "";
              return requester.toLowerCase().includes(q);
            },
          };
    
          const fn = matchers[searchType];
          if (fn) {
            results = tickets.filter(fn);
          } else {
            results = tickets.filter((t) => {
              const category = t.itilcategory_label || t.category || "";
              const requester = t._users_requester_label || t.requester || "";
              return (
                t.name?.toLowerCase().includes(q) ||
                category.toLowerCase().includes(q) ||
                requester.toLowerCase().includes(q)
              );
            });
          }
        }
    
        setSearchResults(results);
        setLoading(false);
      },
      [tickets]
    );
  /* -----------------------------
     Small handlers (wrapped in useCallback for stable refs)
     ----------------------------- */
  const handleTicketClick = useCallback((ticket) => {
    setSelectedTicket(ticket ?? null);
  }, []);

  const handleCloseOverlay = useCallback(() => {
    setSelectedTicket(null);
  }, []);

  const handleLogout = async () => {
    try {
      await supabase?.auth?.signOut();
    } catch (error) {
      console.error("Logout error", error);
    } finally {
      // Clear localStorage
      if (typeof window !== 'undefined') {
        localStorage.clear();
      }
      router.push("/login");
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/30 to-indigo-50/20">
      <div className="max-w-7xl mx-auto px-6 py-8">
        {/* Header with Quick Actions */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="mb-8"
        >
          <div className="flex flex-row lg:flex-row sm:flex-col items-center justify-between">
            <div className="flex items-center gap-4">
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ delay: 0.2, type: "spring" }}
                className="p-3 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-2xl shadow-lg shadow-blue-500/20"
              >
                <div className="w-6 h-6 bg-white/90 rounded-md" />
              </motion.div>
              <div>
                <h1 className="text-3xl font-bold bg-gradient-to-br from-gray-900 to-gray-700 bg-clip-text text-transparent">
                  TickIT Hub
                </h1>
                <p className="text-gray-500 mt-2 mb-3 leading-relaxed">
                  Support ticket management dashboard
                </p>
              </div>
            </div>

            {/* Quick Action Buttons */}
            <div className="flex gap-3">
              <button
                onClick={() => (window.location.href = "/chat")}
                className="cursor-pointer px-4 py-2 bg-white border text-black border-gray-200 rounded-xl hover:shadow-md active:scale-90 transition-all text-sm font-medium"
              >
                + New Ticket
              </button>
              <button
                onClick={handleLogout}
                className="cursor-pointer px-4 py-2 bg-gray-900 text-white rounded-xl shadow-md hover:bg-gray-800 active:scale-90 transition-all text-sm font-semibold"
              >
                Logout
              </button>
            </div>
          </div>
        </motion.div>

        {/* Error Message */}
        {error && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-4 p-4 bg-red-50 border border-red-200 rounded-xl text-sm text-red-800"
          >
            <strong>Error:</strong> {error}
          </motion.div>
        )}

        {/* Empty State Message */}
        {!loading && !error && tickets.length === 0 && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-4 p-6 bg-blue-50 border border-blue-200 rounded-xl text-center"
          >
            <p className="text-blue-800 font-medium">
              No tickets found for the selected time range ({timeRange}).
            </p>
            <p className="text-blue-600 text-sm mt-2">
              Try selecting a different time range or create a new ticket.
            </p>
          </motion.div>
        )}

        {/* Ticket Stats at the top */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="mb-8"
        >
          <TicketStats stats={stats} loading={loading} />
        </motion.div>

        <div className="grid grid-cols-12 gap-6">
          {/* Left Column - Recent Activity */}
          <div className="col-span-4">
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.6, delay: 0.2 }}
              className="bg-white/80 backdrop-blur-xl rounded-2xl border border-white/20 shadow-lg p-6 h-fit"
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-semibold text-gray-900">Recent Activity</h3>
                <span className="text-xs text-gray-500 bg-gray-100 px-2 py-1 rounded-full">
                  Last 24h
                </span>
              </div>
              <div className="space-y-4">
                {recentTickets.map((ticket, index) => {
                  // Map database schema fields with fallback to legacy fields
                  const status = ticket.status_label || ticket.status || "Open";
                  const assignedTeam =
                    ticket._groups_assign_label || ticket.assigned_team || "";
                  const urgencyId = ticket.urgency_id || ticket.urgency;

                  return (
                    <motion.div
                      key={ticket.id}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.3 + index * 0.1 }}
                      className="flex items-center gap-3 p-3 hover:bg-gray-50/50 rounded-xl transition-all duration-200 group cursor-pointer"
                      onClick={() => handleTicketClick(ticket)}
                    >
                      <div
                        className={`w-3 h-3 rounded-full ${statusToDotClass(
                          status
                        )}`}
                      />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-900 truncate group-hover:text-blue-600 transition-colors">
                          {ticket.name}
                        </p>
                        <p className="text-xs text-gray-500 truncate">
                          {assignedTeam} • {formatTime(ticket.created_at)}
                        </p>
                      </div>
                      {urgencyId && (
                        <span
                          className={`px-2 py-1 rounded-full text-xs font-medium whitespace-nowrap ${urgencyBadgeClass(
                            urgencyId
                          )}`}
                        >
                          Urgency {urgencyId}
                        </span>
                      )}
                    </motion.div>
                  );
                })}
              </div>

              {/* View All Button */}
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                className="w-full mt-4 px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl transition-all duration-200 text-sm font-medium"
              >
                View All Activity
              </motion.button>
            </motion.div>
          </div>

          {/* Right Column - Main Search Interface */}
          <div className="col-span-8">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
              className="bg-white/80 backdrop-blur-xl rounded-2xl border border-white/20 shadow-lg p-6"
            >
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h2 className="text-xl font-semibold text-gray-900">
                    Ticket Search & Management
                  </h2>
                  <p className="text-gray-500 text-sm mt-2 mb-4 leading-relaxed">
                    Find and manage support tickets efficiently
                  </p>
                </div>
                <div className="flex gap-3">
                  <select
                    value={timeRange}
                    onChange={(e) => setTimeRange(e.target.value)}
                    className="cursor-pointer text-black text-sm bg-white/80 border border-gray-300 rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="24h">Last 24 hours</option>
                    <option value="7days">Last 7 days</option>
                    <option value="30days">Last 30 days</option>
                  </select>
                </div>
              </div>

              <SearchOptions
                onSearch={handleSearch}
                searchResults={searchResults}
                onTicketClick={handleTicketClick}
                loading={loading}
              />
            </motion.div>
          </div>
        </div>

        {/* Enhanced Ticket Detail Overlay */}
        <AnimatePresence mode="wait">
          {selectedTicket && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3 }}
            >
              <TicketOverlay
                ticket={selectedTicket}
                onClose={handleCloseOverlay}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
