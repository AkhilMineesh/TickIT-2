"use client";

import { motion, AnimatePresence } from "framer-motion";
import { useState } from "react";

export default function GlpiTicketsPage() {
  const [loading, setLoading] = useState(false);
  const [selectedTicket, setSelectedTicket] = useState(null);

  // Example mock GLPI data
  const glpiTickets = [
    { id: 9001, title: "Network Down", status: "Open", category: "Network", priority: 4, date: "2024-02-01", requester: "john.doe@pgc.com", description: "Complete network outage in Block-B." },
    { id: 9002, title: "Email Sync Failure", status: "In Progress", category: "Messaging", priority: 3, date: "2024-02-03", requester: "susan@pgc.com", description: "Emails not syncing on Outlook mobile." },
    { id: 9003, title: "Password Reset", status: "Resolved", category: "Accounts", priority: 1, date: "2024-02-05", requester: "mark@pgc.com", description: "User forgot password; reset required." },
  ];

  // Handle refresh click
  const handleRefresh = () => {
    setLoading(true);

    setTimeout(() => {
      setLoading(false);
    }, 1200); // simulate loading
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
              GLPI Tickets
            </h1>
            <p className="text-gray-500 mt-1">Tickets fetched from GLPI REST API</p>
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
            <h2 className="text-xl font-semibold text-gray-900">GLPI Ticket List</h2>
            <p className="text-gray-500 text-sm mt-1">Live tickets imported from GLPI</p>
          </div>

          {/* Refresh button */}
          <button
            onClick={handleRefresh}
            className="px-4 py-2 bg-blue-500 text-white rounded-xl hover:bg-blue-600 transition text-sm flex items-center gap-2"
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
              {glpiTickets.map((t, index) => (
                <motion.tr
                  key={t.id}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.1 }}
                  className="border-b last:border-none hover:bg-gray-50 cursor-pointer"
                  onClick={() => setSelectedTicket(t)}
                >
                  <td className="text-black px-6 py-4 font-medium">{t.id}</td>
                  <td className="text-black px-6 py-4">{t.title}</td>
                  <td className="text-black px-6 py-4">{t.category}</td>
                  <td className="px-6 py-4">
                    <span className={`px-2 py-1 rounded-full text-xs ${
                      t.priority >= 4
                        ? "bg-red-100 text-red-700"
                        : t.priority === 3
                        ? "bg-orange-100 text-orange-700"
                        : "bg-green-100 text-green-700"
                    }`}>
                      {t.priority}
                    </span>
                  </td>
                  <td className="text-black px-6 py-4">{t.status}</td>
                  <td className="text-black px-6 py-4">{t.requester}</td>
                  <td className="text-black px-6 py-4">{t.date}</td>
                </motion.tr>
              ))}
            </tbody>
          </table>
        </div>
      </motion.div>

      {/* Ticket Popup Overlay */}
      <AnimatePresence>
        {selectedTicket && (
          <motion.div
            className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center px-4"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <motion.div
              initial={{ scale: 0.8, opacity: 0, y: 50 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.8, opacity: 0 }}
              transition={{ duration: 0.3, type: "spring" }}
              className="bg-white rounded-2xl p-6 w-full max-w-lg shadow-xl"
            >
              <h2 className="text-xl font-bold text-gray-900 mb-4">
                Ticket #{selectedTicket.id}
              </h2>

              <p className="text-gray-700 mb-2">
                <span className="font-semibold">Title:</span> {selectedTicket.title}
              </p>

              <p className="text-gray-700 mb-2">
                <span className="font-semibold">Category:</span> {selectedTicket.category}
              </p>

              <p className="text-gray-700 mb-2">
                <span className="font-semibold">Requester:</span> {selectedTicket.requester}
              </p>

              <p className="text-gray-700 mb-2">
                <span className="font-semibold">Status:</span> {selectedTicket.status}
              </p>

              <p className="text-gray-700 mb-2">
                <span className="font-semibold">Created:</span> {selectedTicket.date}
              </p>

              <p className="text-gray-700 mb-4">
                <span className="font-semibold">Description:</span> {selectedTicket.description}
              </p>

              <button
                onClick={() => setSelectedTicket(null)}
                className="mt-4 px-4 py-2 bg-blue-500 text-white rounded-xl hover:bg-blue-600 transition w-full"
              >
                Close
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

    </div>
  );
}