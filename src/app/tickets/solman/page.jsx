"use client";

import { motion, AnimatePresence } from "framer-motion";
import { useState, useEffect } from "react";
import EnhancedTicketDetail from "@/components/tickets/EnhancedTicketDetail";

export default function SolmanTicketsPage() {
  const [loading, setLoading] = useState(true);
  const [selectedTicket, setSelectedTicket] = useState(null);
  const [tickets, setTickets] = useState([]);

  // Fetch tickets from API
  const fetchTickets = async () => {
    try {
      setLoading(true);
      const response = await fetch("/api/solman/tickets");
      const result = await response.json();

      if (response.ok) {
        setTickets(result.tickets || []);
      } else {
        console.error("Error fetching tickets:", result.error);
        setTickets([]);
      }
    } catch (err) {
      console.error("Error fetching Solman tickets:", err);
      setTickets([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTickets();
  }, []);

  // Handle refresh click
  const handleRefresh = () => {
    fetchTickets();
  };

  // Map Solman ticket to EnhancedTicketDetail format
  const mapTicketForDetail = (ticket) => {
    return {
      id: ticket.id,
      title: ticket.title || `Ticket #${ticket.id}`,
      status: ticket.status || "New",
      category: ticket.category || ticket.incident_type || "General",
      priority: ticket.priority === "Critical" ? 5 : 
                ticket.priority === "High" ? 4 :
                ticket.priority === "Medium" ? 3 :
                ticket.priority === "Low" ? 2 : 1,
      date: ticket.created_at ? new Date(ticket.created_at).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
      requester: ticket.requester_name || ticket.requester_email || "Unknown",
      description: ticket.description || "No description provided"
    };
  };

  // Get priority badge color
  const getPriorityColor = (priority) => {
    if (!priority) return "bg-green-100 text-green-700";
    const priorityNum = priority === "Critical" ? 5 : 
                        priority === "High" ? 4 :
                        priority === "Medium" ? 3 :
                        priority === "Low" ? 2 : 1;
    if (priorityNum >= 4) return "bg-red-100 text-red-700";
    if (priorityNum === 3) return "bg-orange-100 text-orange-700";
    return "bg-green-100 text-green-700";
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/30 to-indigo-50/20 p-8">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="max-w-7xl mx-auto mb-10 flex items-center justify-between"
      >
        <div className="flex items-center gap-4">
          <div className="p-3 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-2xl shadow-lg shadow-blue-500/20">
            <div className="w-6 h-6 bg-white/90 rounded-md" />
          </div>
          <div>
            <h1 className="text-3xl font-bold bg-gradient-to-br from-gray-900 to-gray-700 bg-clip-text text-transparent">
              Solman Tickets
            </h1>
            <p className="text-gray-500 mt-1">
              Tickets fetched from SAP Solution Manager
            </p>
          </div>
        </div>

        <button
          onClick={() => (window.location.href = "/admin")}
          className="cursor-pointer px-4 py-2 bg-white border text-black border-gray-300 rounded-xl hover:shadow-md transition text-sm"
        >
          ← Back to Dashboard
        </button>
      </motion.div>

      {/* Tickets Card */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.4 }}
        className="max-w-7xl mx-auto bg-white/80 backdrop-blur-xl rounded-2xl border border-white/20 shadow-lg p-8"
      >
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-xl font-semibold text-gray-900">
              Solman Ticket List
            </h2>
            <p className="text-gray-500 text-sm mt-1">
              Live tickets imported from SAP Solution Manager
            </p>
          </div>

          {/* Refresh button */}
          <button
            onClick={handleRefresh}
            disabled={loading}
            className="px-4 py-2 bg-blue-500 text-white rounded-xl hover:bg-blue-600 transition text-sm flex items-center gap-2 disabled:opacity-50"
          >
            {loading ? (
              <span className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full"></span>
            ) : (
              "Refresh"
            )}
          </button>
        </div>

        {/* Table */}
        <div className="overflow-hidden rounded-2xl border border-gray-200 shadow-sm">
          <table className="min-w-full bg-white">
            <thead className="bg-gray-100">
              <tr className="text-left text-sm text-gray-600">
                <th className="text-black px-6 py-3">Ticket ID</th>
                <th className="text-black px-6 py-3">Title</th>
                <th className="text-black px-6 py-3">Category</th>
                <th className="text-black px-6 py-3">Priority</th>
                <th className="text-black px-6 py-3">Status</th>
                <th className="text-black px-6 py-3">Requester</th>
                <th className="text-black px-6 py-3">Created</th>
              </tr>
            </thead>

            <tbody>
              {loading && tickets.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-12 text-center text-gray-500">
                    <span className="animate-spin h-6 w-6 border-2 border-blue-500 border-t-transparent rounded-full inline-block mb-2"></span>
                    <p>Loading tickets...</p>
                  </td>
                </tr>
              ) : tickets.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-12 text-center text-gray-500">
                    No tickets found
                  </td>
                </tr>
              ) : (
                tickets.map((t, index) => (
                  <motion.tr
                    key={t.id}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.1 }}
                    className="border-b last:border-none hover:bg-gray-50 cursor-pointer"
                    onClick={() => setSelectedTicket(mapTicketForDetail(t))}
                  >
                    <td className="text-black px-6 py-4 font-medium">{t.id}</td>
                    <td className="text-black px-6 py-4">{t.title || `Ticket #${t.id}`}</td>
                    <td className="text-black px-6 py-4">{t.category || t.incident_type || "General"}</td>
                    <td className="px-6 py-4">
                      {t.priority && (
                        <span
                          className={`px-2 py-1 rounded-full text-xs font-medium ${getPriorityColor(t.priority)}`}
                        >
                          {t.priority}
                        </span>
                      )}
                    </td>
                    <td className="text-black px-6 py-4">{t.status || "New"}</td>
                    <td className="text-black px-6 py-4">{t.requester_name || t.requester_email || "Unknown"}</td>
                    <td className="text-black px-6 py-4">
                      {t.created_at
                        ? new Date(t.created_at).toLocaleDateString("en-US", {
                            year: "numeric",
                            month: "short",
                            day: "numeric"
                          })
                        : "N/A"}
                    </td>
                  </motion.tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </motion.div>

      {/* Enhanced Ticket Detail Overlay */}
      <AnimatePresence>
        {selectedTicket && (
          <EnhancedTicketDetail
            ticket={selectedTicket}
            onClose={() => setSelectedTicket(null)}
            source="Solman"
          />
        )}
      </AnimatePresence>
    </div>
  );
}
