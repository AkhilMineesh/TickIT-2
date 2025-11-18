"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useRouter } from "next/navigation";
import TicketStats from "./dashboard/TicketStats";
import SearchOptions from "./dashboard/SearchOptions";
import TicketOverlay from "./dashboard/TicketOverlay";
import { supabase } from "@/lib/supabaseClient";

/**
 * NOTE:
 * - UI (structure & classNames) preserved exactly.
 * - Internal improvements: useMemo/useCallback, helper utilities, safer guards,
 *   reduced recomputation, clearer variable names.
 */

/* -----------------------------
   Mock tickets (unchanged content)
   ----------------------------- */
const mockTickets = [
  {
    id: 1234,
    name: "VPN Access Issue",
    status: "Open",
    urgency: 4,
    priority: 5,
    requester: "john.doe@powergrid.com",
    assigned_team: "Network Team",
    created_at: "2024-01-15 10:30:00",
    content: "User cannot connect to VPN.",
    category: "Network Access",
  },
  {
    id: 5678,
    name: "Email Delivery Delay",
    status: "In Progress",
    urgency: 3,
    priority: 3,
    requester: "susan.smith@powergrid.com",
    assigned_team: "Messaging Team",
    created_at: "2024-01-20 14:45:00",
    content: "Emails are taking hours to deliver.",
    category: "Email Services",
  },
  {
    id: 9101,
    name: "Printer Not Responding",
    status: "Resolved",
    urgency: 2,
    priority: 2,
    requester: "mark.jones@powergrid.com",
    assigned_team: "Hardware Support",
    created_at: "2024-01-25 09:15:00",
    content: "Office printer not responding to requests.",
    category: "Hardware",
  },
  {
    id: 1121,
    name: "Password Reset Request",
    status: "Closed",
    urgency: 1,
    priority: 1,
    requester: "alice.green@powergrid.com",
    assigned_team: "IT Helpdesk",
    created_at: "2024-01-28 08:00:00",
    content: "User forgot password and needed reset.",
    category: "Account Management",
  },
  {
    id: 1314,
    name: "Software Installation Request",
    status: "In Progress",
    urgency: 2,
    priority: 3,
    requester: "bob.miller@powergrid.com",
    assigned_team: "IT Helpdesk",
    created_at: "2024-02-01 11:20:00",
    content: "Request to install new accounting software.",
    category: "Software",
  },
  {
    id: 1516,
    name: "Network Latency Issue",
    status: "In Progress",
    urgency: 5,
    priority: 5,
    requester: "carol.wilson@powergrid.com",
    assigned_team: "Network Team",
    created_at: "2024-02-03 09:10:00",
    content: "High latency on corporate VPN network.",
    category: "Network Access",
  },
  {
    id: 1718,
    name: "Workstation Hardware Upgrade",
    status: "Pending",
    urgency: 3,
    priority: 4,
    requester: "david.lee@powergrid.com",
    assigned_team: "Hardware Support",
    created_at: "2024-02-05 15:30:00",
    content: "Upgrade RAM and SSD on employee workstation.",
    category: "Hardware",
  },
  {
    id: 1920,
    name: "Email Spam Filter Issue",
    status: "Resolved",
    urgency: 2,
    priority: 2,
    requester: "emily.clark@powergrid.com",
    assigned_team: "Messaging Team",
    created_at: "2024-02-07 13:45:00",
    content: "Spam emails not being filtered properly.",
    category: "Email Services",
  },
  {
    id: 2122,
    name: "Access Request for Shared Drive",
    status: "Closed",
    urgency: 1,
    priority: 1,
    requester: "frank.king@powergrid.com",
    assigned_team: "IT Helpdesk",
    created_at: "2024-02-10 10:05:00",
    content: "User needs access to shared finance drive.",
    category: "Account Management",
  },
];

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
  return normalizedStatus.includes("open")
    ? "bg-green-500"
    : normalizedStatus.includes("progress")
    ? "bg-blue-500"
    : normalizedStatus.includes("resolved")
    ? "bg-gray-500"
    : "bg-purple-500";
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
  // Tickets state: default to mockTickets. In real app, replace with fetch & setTickets.
  const [tickets, setTickets] = useState(mockTickets);

  // Loading state
  const [loading, setLoading] = useState(true);

  // Search results shown in list - initialized from tickets
  const [searchResults, setSearchResults] = useState(() => mockTickets);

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
        const status = t.status_label || t.status || "";
        const normalizedStatus = status.toLowerCase();
        if (normalizedStatus.includes("open")) acc.open++;
        else if (normalizedStatus.includes("progress")) acc.inProgress++;
        else if (normalizedStatus.includes("resolved")) acc.resolved++;
        else if (normalizedStatus.includes("closed")) acc.closed++;
        return acc;
      },
      { open: 0, inProgress: 0, resolved: 0, closed: 0, total: 0 }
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
     Simulate initial data load once (kept lightweight)
     - sets searchResults and loading flag
     ----------------------------- */
  useEffect(() => {
    // If in future you fetch from API, setLoading(true) before fetching
    setSearchResults(tickets);
    setLoading(false);
  }, [tickets]);

  /* -----------------------------
     Search handler (useCallback)
     - optimized and clearer than many if/else chains
     ----------------------------- */
  const handleSearch = useCallback(
    (searchType, query = "") => {
      setLoading(true);

      // If there's no tickets yet, quickly clear results
      if (!tickets || tickets.length === 0) {
        setSearchResults([]);
        setLoading(false);
        return;
      }

      const q = (query || "").trim().toLowerCase();

      // Helper: field matchers (support both schema and legacy fields)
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

      let results = tickets;

      if (searchType === "all") {
        results = tickets;
      } else if (searchType === "status") {
        // If user passed an empty query for status, show all
        // Support both schema and legacy status fields
        results = q
          ? tickets.filter((t) => {
              const status = t.status_label || t.status || "";
              return status.toLowerCase() === q;
            })
          : tickets;
      } else if (q !== "") {
        const fn = matchers[searchType];
        if (fn) {
          results = tickets.filter(fn);
        } else {
          // fallback: search title & category & requester (both schema and legacy)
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
    setSearchResults(results);
    setLoading(false);
  };

  const recentTickets = tickets.slice(0, 4); // Last 4 tickets

  const handleLogout = async () => {
    try {
      await supabase?.auth?.signOut();
    } catch (error) {
      console.error("Logout error", error);
    } finally {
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
          <div className="flex items-start justify-between">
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
                <p className="text-gray-500 mt-1">
                  Support ticket management dashboard
                </p>
              </div>
            </div>

            {/* Quick Action Buttons */}
            <div className="flex gap-3">
              <button
                onClick={() => (window.location.href = "/chat")}
                className="cursor-pointer px-4 py-2 bg-white border text-black border-gray-200 rounded-xl hover:shadow-md transition-shadow text-sm font-medium"
              >
                + New Ticket
              </button>
              <button
                onClick={handleLogout}
                className="cursor-pointer px-4 py-2 bg-gray-900 text-white rounded-xl shadow-md hover:bg-gray-800 transition-colors text-sm font-semibold"
              >
                Logout
              </button>
            </div>
          </div>
        </motion.div>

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
                  <p className="text-gray-500 text-sm mt-1">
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
