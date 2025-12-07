"use client";

import { motion } from "framer-motion";
import { Calendar, Tag, ArrowRight, Link as LinkIcon } from "lucide-react";

export default function TicketCard({ ticket, index, onClick }) {
  const status = ticket.status_label || ticket.status || "New";
  const category =
    ticket.itilcategory_label || ticket.category || "";
  const assignedTeam =
    ticket._groups_assign_label || ticket.assigned_team || "Unassigned";
  const urgencyId = ticket.urgency_id || ticket.urgency;

  // Get status badge class
  const getStatusBadgeClass = (status) => {
    const normalizedStatus = status?.toLowerCase() || "";

    if (
      normalizedStatus.includes("solved") ||
      normalizedStatus.includes("resolved")
    ) {
      return "text-green-700 bg-green-100 border-green-200";
    } else if (
      normalizedStatus.includes("new") ||
      normalizedStatus.includes("open")
    ) {
      return "text-blue-700 bg-blue-100 border-blue-200";
    } else if (
      normalizedStatus.includes("in-progress") ||
      normalizedStatus.includes("process") ||
      normalizedStatus.includes("assigned") ||
      normalizedStatus.includes("planned")
    ) {
      return "text-amber-700 bg-amber-100 border-amber-200";
    } else if (normalizedStatus.includes("closed")) {
      return "text-gray-700 bg-gray-100 border-gray-200";
    } else if (normalizedStatus.includes("pending")) {
      return "text-violet-700 bg-violet-100 border-violet-200";
    }
    return "text-gray-700 bg-gray-100 border-gray-200";
  };

  // Format status for display
  const formatStatusDisplay = (status) => {
    const normalizedStatus = status?.toLowerCase() || "";

    if (
      normalizedStatus.includes("solved") ||
      normalizedStatus.includes("resolved")
    ) {
      return "Solved";
    } else if (
      normalizedStatus.includes("new") ||
      normalizedStatus.includes("open")
    ) {
      return "New";
    } else if (
      normalizedStatus.includes("progress") ||
      normalizedStatus.includes("processing") ||
      normalizedStatus.includes("assigned") ||
      normalizedStatus.includes("planned")
    ) {
      return "In Progress";
    } else if (normalizedStatus.includes("closed")) {
      return "Closed";
    }
    return status || "Unknown";
  };

  // Format date
  const formatDate = (dateString) => {
    if (!dateString) return "";
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: index * 0.05 }}
      onClick={onClick}
      className="bg-white border border-gray-200 rounded-xl p-5 cursor-pointer transition-all duration-200 shadow-sm hover:shadow-lg group"
    >
      {/* Status Badge */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex flex-row gap-4 items-center">
          <span className="text-black text-md font-semibold">#{ticket.id}</span>
          <span
            className={`inline-flex items-center px-3 py-1.5 rounded-lg text-xs font-semibold border ${getStatusBadgeClass(
              status
            )}`}
          >
            {formatStatusDisplay(status)}
          </span>
          {ticket.is_linked && (
            <span
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold bg-purple-100 text-purple-700 border border-purple-200"
              title={`Linked to ${ticket.parent_ticket_type?.toUpperCase()}#${ticket.parent_ticket_id}`}
            >
              <LinkIcon className="w-3 h-3" />
              Linked
            </span>
          )}
        </div>
        
        {urgencyId && (
          <span
            className={`px-2.5 py-1 rounded-lg text-xs font-bold ${
              urgencyId >= 4
                ? "bg-red-100 text-red-700"
                : urgencyId >= 3
                ? "bg-orange-100 text-orange-700"
                : "bg-blue-100 text-blue-700"
            }`}
          >
            U{urgencyId}
          </span>
        )}
      </div>

      {/* Title */}
      <h3 className="text-base font-bold text-gray-900 mb-3 line-clamp-2 transition-colors">
        {ticket.name || ticket.title || "Untitled Ticket"}
      </h3>

      {/* Category and Team */}
      <div className="space-y-2 mb-4">
        {category && (
          <div className="flex items-center gap-2 text-sm text-gray-600">
            <Tag className="w-4 h-4 text-gray-400" />
            <span className="font-medium">{category}</span>
          </div>
        )}
        <div className="flex items-center gap-2 text-sm text-gray-500">
          <div className="w-1.5 h-1.5 rounded-full bg-gray-400"></div>
          <span>{assignedTeam}</span>
        </div>
      </div>

      {/* Date */}
      {ticket.created_at && (
        <div className="flex items-center gap-2 text-xs text-gray-500 pt-3 border-t border-gray-100">
          <Calendar className="w-3.5 h-3.5" />
          <span>{formatDate(ticket.created_at)}</span>
        </div>
      )}

      {/* Arrow indicator */}
      <div className="mt-4 flex items-center text-blue-600 opacity-0 group-hover:opacity-100 transition-opacity">
        <span className="text-xs font-semibold mr-2">View Details</span>
        <ArrowRight className="w-4 h-4" />
      </div>
    </motion.div>
  );
}

