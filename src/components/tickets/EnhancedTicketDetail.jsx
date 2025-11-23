"use client";

import { motion } from "framer-motion";
import ReactMarkdown from "react-markdown";
import SlaStatusCard from "../sla/SlaStatusCard";

const getStatusBadgeClass = (status) => {
  const normalized = (status || "").toLowerCase();

  if (normalized.includes("new") || normalized.includes("open")) {
    return "bg-blue-100 text-blue-700 border border-blue-200";
  } else if (
    normalized.includes("progress") ||
    normalized.includes("processing") ||
    normalized.includes("assigned")
  ) {
    return "bg-amber-100 text-amber-700 border border-amber-200";
  } else if (normalized.includes("solved") || normalized.includes("resolved")) {
    return "bg-green-100 text-green-700 border border-green-200";
  } else if (normalized.includes("closed")) {
    return "bg-gray-100 text-gray-700 border border-gray-200";
  } else if (normalized.includes("pending")) {
    return "bg-violet-100 text-violet-700 border border-violet-200";
  }
  return "bg-gray-100 text-gray-700 border border-gray-200";
};

const getPriorityBadgeClass = (priority) => {
  if (priority >= 5) {
    return "bg-red-100 text-red-700 border border-red-200";
  } else if (priority >= 4) {
    return "bg-orange-100 text-orange-700 border border-orange-200";
  } else if (priority >= 3) {
    return "bg-yellow-100 text-yellow-700 border border-yellow-200";
  }
  return "bg-green-100 text-green-700 border border-green-200";
};

const formatDate = (dateString) => {
  if (!dateString) return "N/A";
  try {
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return dateString;
  }
};

const InfoRow = ({ label, value, className = "" }) => (
  <div
    className={`flex justify-between items-start py-2.5 border-b border-gray-200/50 last:border-0 ${className}`}
  >
    <span className="text-sm font-medium text-gray-600 flex-shrink-0 pr-4">
      {label}
    </span>
    <span className="text-sm text-gray-900 text-right font-semibold flex-1">
      {value || "N/A"}
    </span>
  </div>
);

export default function EnhancedTicketDetail({
  ticket,
  onClose,
  source = "GLPI",
}) {
  if (!ticket) return null;

  const {
    id,
    title,
    description,
    status,
    category,
    priority,
    date,
    requester,
  } = ticket;

  const statusBadge = getStatusBadgeClass(status);
  const priorityBadge = getPriorityBadgeClass(priority || 3);

  const sourceColors = {
    GLPI: "from-gray-100 to-gray-200",
    Email: "from-gray-100 to-gray-200",
    Chat: "from-gray-100 to-gray-200",
    Solman: "from-gray-100 to-gray-200",
  };

  const sourceColor = sourceColors[source] || sourceColors.GLPI;

  // Build activity timeline
  const timeline = [
    {
      label: "Ticket created",
      detail: `Submitted by ${
        requester?.split("@")[0]?.replace(/\./g, " ") || requester || "Unknown"
      }`,
      timestamp: date,
      icon: "📝",
    },
    {
      label: `Status: ${status}`,
      detail: "Current ticket status",
      timestamp: date,
      icon: "🔄",
    },
    {
      label: `Category: ${category || "Uncategorized"}`,
      detail: "Ticket category assigned",
      timestamp: date,
      icon: "🏷️",
    },
  ];

  return (
    <motion.div
      className="fixed inset-0 z-50 flex items-center justify-center  backdrop-blur-xl px-4 py-6 overflow-y-auto"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <motion.div
        initial={{ scale: 0.95, opacity: 0, y: 20 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.95, opacity: 0, y: 20 }}
        transition={{ duration: 0.3, type: "spring" }}
        className="w-full max-w-4xl bg-white/25 backdrop-blur-3xl rounded-3xl shadow-2xl border border-white/60 overflow-hidden flex flex-col max-h-[90vh] ring-2 ring-white/40"
        onClick={(e) => e.stopPropagation()}
        style={{
          boxShadow:
            "0 8px 32px 0 rgba(31, 38, 135, 0.37), inset 0 1px 0 0 rgba(255, 255, 255, 0.5)",
        }}
      >
        {/* Header */}
        <div
          className="bg-white/35 backdrop-blur-3xl border-b border-white/40 px-6 py-5 flex-shrink-0 shadow-lg"
          style={{ backdropFilter: "blur(40px)" }}
        >
          <div className="flex items-start justify-between">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-3 mb-3">
                <span className="text-xs font-semibold text-gray-700 bg-white/60 backdrop-blur-xl px-3 py-1 rounded-full border border-white/50 shadow-sm">
                  {source} TICKET #{id}
                </span>
                <span
                  className={`px-3 py-1 rounded-full text-xs font-semibold backdrop-blur-sm border ${statusBadge}`}
                >
                  {status}
                </span>
                {priority && (
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-semibold backdrop-blur-sm border ${priorityBadge}`}
                  >
                    Priority {priority}
                  </span>
                )}
              </div>
              <div className="flex items-start gap-4">
                <div className="flex-1 min-w-0">
                  <h1 className="text-2xl font-bold text-gray-900 truncate pr-4">
                    {title}
                  </h1>
                  {category && (
                    <p className="text-gray-600 text-sm mt-2">{category}</p>
                  )}
                </div>

                {/* Additional Details Section - Moved to Header */}
                <div
                  className="bg-blue-100/35 backdrop-blur-3xl border border-blue-200/70 rounded-2xl p-3 shadow-xl ring-2 ring-blue-200/40 flex-shrink-0 w-1/3"
                  style={{ backdropFilter: "blur(40px)" }}
                >
                  <div className="flex items-start gap-2">
                    <div className="flex-shrink-0 w-4 h-4 text-blue-600 mt-0.5">
                      ℹ️
                    </div>
                    <div>
                      <h4 className="font-semibold text-blue-900 text-xs mb-0.5">
                        Ticket Information
                      </h4>
                      <p className="text-blue-700 text-xs leading-tight">
                        Imported from {source}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <button
              onClick={onClose}
              className="cursor-pointer active:scale-90 flex-shrink-0 w-10 h-10 rounded-full bg-white/50 hover:bg-white/60 backdrop-blur-xl border border-white/60 flex items-center justify-center text-gray-700 hover:text-gray-900 transition-all duration-200 ml-4 shadow-lg ring-1 ring-white/30"
            >
              ✕
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto bg-gradient-to-br from-white/20 to-white/30">
          <div className="grid grid-cols-1 lg:grid-cols-[300px_minmax(0,1fr)]">
            {/* Left Column - Key Information */}
            <div className="border-r border-white/30 p-6">
              <div className="space-y-6">
                {/* Quick Info Card */}
                <div
                  className="bg-white/35 backdrop-blur-3xl border border-white/60 rounded-2xl p-4 shadow-xl ring-2 ring-white/30"
                  style={{ backdropFilter: "blur(40px)" }}
                >
                  <h3 className="font-semibold text-gray-900 text-sm mb-4 pb-2 border-b border-gray-200/50">
                    Quick Info
                  </h3>
                  <div className="space-y-1">
                    <InfoRow label="Ticket ID" value={`#${id}`} />
                    <InfoRow label="Status" value={status} />
                    {priority && (
                      <InfoRow label="Priority" value={`Level ${priority}`} />
                    )}
                    <InfoRow label="Category" value={category} />
                    <InfoRow label="Source" value={source} />
                  </div>
                </div>

                {/* Requester Card */}
                {/* <div className="bg-white border border-gray-200 rounded-xl p-4 shadow-sm">
                  <h3 className="font-semibold text-gray-900 text-sm mb-4 pb-2 border-b border-gray-100">
                    Requester
                  </h3>
                  <div className="space-y-2">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-100 to-blue-50 border border-blue-200 flex items-center justify-center text-sm font-bold text-blue-700">
                        {requester?.[0]?.toUpperCase() || "?"}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-gray-900 truncate">
                          {requester?.split("@")[0]?.replace(/\./g, " ") ||
                            requester ||
                            "Unknown"}
                        </p>
                        <p className="text-xs text-gray-500 truncate">
                          {requester}
                        </p>
                      </div>
                    </div>
                  </div>
                </div> */}

                {/* Dates Card */}
                <div
                  className="bg-white/35 backdrop-blur-3xl border border-white/60 rounded-2xl p-4 shadow-xl ring-2 ring-white/30"
                  style={{ backdropFilter: "blur(40px)" }}
                >
                  <h3 className="font-semibold text-gray-900 text-sm mb-4 pb-2 border-b border-gray-200/50">
                    Timeline
                  </h3>
                  <div className="space-y-3">
                    <div>
                      <p className="text-xs text-gray-500 mb-1">Created</p>
                      <p className="text-sm font-semibold text-gray-900">
                        {formatDate(date)}
                      </p>
                    </div>
                  </div>
                </div>

                {/* SLA Status Card */}
                <SlaStatusCard ticketId={id} />
              </div>
            </div>

            {/* Right Column - Description & Details */}
            <div className="p-6">
              <div className="space-y-6">
                {/* Description */}
                <div>
                  <h3 className="font-semibold text-gray-900 text-base mb-3 flex items-center gap-2">
                    <span className="w-1 h-5 bg-gradient-to-b from-blue-500 to-indigo-600 rounded"></span>
                    Description
                  </h3>
                  <div
                    className="bg-white/35 backdrop-blur-3xl border border-white/60 rounded-2xl p-4 shadow-xl ring-2 ring-white/30"
                    style={{ backdropFilter: "blur(40px)" }}
                  >
                    {description ? (
                      <div className="prose prose-sm max-w-none text-gray-700">
                        <ReactMarkdown
                          components={{
                            p: ({ children }) => (
                              <p className="text-gray-700 mb-2">{children}</p>
                            ),
                            strong: ({ children }) => (
                              <strong className="text-gray-900 font-semibold">
                                {children}
                              </strong>
                            ),
                            ul: ({ children }) => (
                              <ul className="list-disc list-inside text-gray-700 space-y-1">
                                {children}
                              </ul>
                            ),
                            ol: ({ children }) => (
                              <ol className="list-decimal list-inside text-gray-700 space-y-1">
                                {children}
                              </ol>
                            ),
                            li: ({ children }) => (
                              <li className="text-gray-700">{children}</li>
                            ),
                          }}
                        >
                          {description}
                        </ReactMarkdown>
                      </div>
                    ) : (
                      <p className="text-gray-400 italic text-sm">
                        No description provided
                      </p>
                    )}
                  </div>
                </div>

                {/* Activity Timeline */}
                <div>
                  <h3 className="font-semibold text-gray-900 text-base mb-4 flex items-center gap-2">
                    <span className="w-1 h-5 bg-gradient-to-b from-blue-500 to-indigo-600 rounded"></span>
                    Activity Timeline
                  </h3>
                  <div className="space-y-4">
                    {timeline.map((event, idx) => (
                      <div key={idx} className="relative flex gap-4 group">
                        {/* Timeline line */}
                        {idx !== timeline.length - 1 && (
                          <div className="absolute left-5 top-8 bottom-0 w-0.5 bg-gray-300/50 group-last:hidden" />
                        )}

                        {/* Icon */}
                        <div className="flex-shrink-0 w-10 h-10 rounded-full bg-white/50 backdrop-blur-xl border border-white/60 flex items-center justify-center text-sm shadow-lg ring-1 ring-white/30">
                          {event.icon}
                        </div>

                        {/* Content */}
                        <div
                          className="flex-1 min-w-0 bg-white/35 backdrop-blur-3xl rounded-xl border border-white/60 p-4 hover:bg-white/45 transition-all duration-200 shadow-xl ring-2 ring-white/30"
                          style={{ backdropFilter: "blur(40px)" }}
                        >
                          <div className="flex items-start justify-between mb-1">
                            <h4 className="font-semibold text-gray-900 text-sm">
                              {event.label}
                            </h4>
                            <span className="text-xs text-gray-500 font-medium flex-shrink-0 ml-2">
                              {formatDate(event.timestamp)}
                            </span>
                          </div>
                          <p className="text-sm text-gray-600 mb-2">
                            {event.detail}
                          </p>
                          <div className="flex items-center gap-2 text-xs text-gray-400">
                            <span>System</span>
                            <span>•</span>
                            <span>Automatic update</span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div
          className="border-t border-white/40 px-6 py-4 bg-white/30 backdrop-blur-3xl flex-shrink-0 flex items-center justify-between shadow-lg"
          style={{ backdropFilter: "blur(40px)" }}
        >
          <p className="text-xs text-gray-600">
            Last updated: {formatDate(date)}
          </p>
          <button
            onClick={onClose}
            className="px-6 py-2 bg-white/50 hover:bg-white/60 backdrop-blur-xl border border-white/70 text-gray-700 rounded-xl transition-all text-sm font-medium shadow-xl hover:shadow-2xl ring-2 ring-white/40"
          >
            Close
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}
