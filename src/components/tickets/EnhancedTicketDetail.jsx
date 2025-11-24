"use client";

import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import ReactMarkdown from "react-markdown";
import { CheckCircle } from "lucide-react";
import SlaStatusCard from "../sla/SlaStatusCard";
import { getUser } from "@/lib/auth";
import ResolutionFormModal from "./ResolutionFormModal";
import CreateKBFromTicketModal from "./CreateKBFromTicketModal";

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

// Check if user can resolve a ticket
// User can resolve if:
// 1. User exists
// 2. Ticket is assigned to the user (via _users_id_assign or assigned_to_user_id)
// 3. User is a support employee, admin, or super admin
const canUserResolveTicket = (user, ticket) => {
  if (!user || !ticket) return false;

  // Admins and super admins can always resolve
  const userRole = user.role?.toLowerCase();

  // Support employees can resolve tickets assigned to them
  if (userRole === "support employee") {
    const assignedUserId =
      ticket._users_id_assign ||
      ticket.assigned_to_user_id ||
      ticket.assigned_to;
    
    // For Solman tickets, assigned_to is a text field that might contain user_id, email, or username
    // Convert all to strings for reliable comparison
    const assignedUserIdStr = assignedUserId ? String(assignedUserId).trim() : null;
    const userUserIdStr = user.user_id ? String(user.user_id).trim() : null;
    const userEmailStr = user.email ? String(user.email).trim().toLowerCase() : null;
    const userUsernameStr = user.username ? String(user.username).trim() : null;
    
    // Also check the original values in case they match without conversion
    const matches = 
      (assignedUserIdStr && userUserIdStr  === userUserIdStr) ||
      (assignedUserIdStr && userEmailStr && assignedUserIdStr.toLowerCase() === userEmailStr) ||
      (assignedUserIdStr && userUsernameStr && assignedUserIdStr.toLowerCase() === userUsernameStr.toLowerCase()) ||
      (assignedUserId && user.user_id && String(assignedUserId) === String(user.user_id)) ||
      (assignedUserId && user.email && String(assignedUserId).toLowerCase() === String(user.email).toLowerCase()) ||
      (assignedUserId && user.username && String(assignedUserId).toLowerCase() === String(user.username).toLowerCase());
    
    console.log("canUserResolveTicket - Assignment check:", {
      isSolman: ticket._is_solman || ticket._source === "solman",
      assignedUserId,
      assignedUserIdStr,
      user: {
        user_id: user.user_id,
        user_id_str: userUserIdStr,
        email: user.email,
        email_str: userEmailStr,
        username: user.username,
        username_str: userUsernameStr,
      },
      matches,
    });
    
    return matches;
  }

  return false;
};

export default function EnhancedTicketDetail({
  ticket,
  onClose,
  source = "GLPI",
  onTicketUpdated,
}) {
  const [showResolutionModal, setShowResolutionModal] = useState(false);
  const [showKBModal, setShowKBModal] = useState(false);
  const [kbTicket, setKbTicket] = useState(null);
  const [localTicketStatus, setLocalTicketStatus] = useState(
    ticket?.status || ticket?.status_label
  );

  // Effect to open KB modal when kbTicket is set
  useEffect(() => {
    if (kbTicket) {
      console.log(
        "useEffect: kbTicket is set, opening KB modal. kbTicket:",
        kbTicket
      );
      setShowKBModal(true);
    } else {
      console.log("useEffect: kbTicket is null, closing KB modal");
      setShowKBModal(false);
    }
  }, [kbTicket]);

  if (!ticket) return null;

  const {
    id,
    title,
    name,
    description,
    content,
    content_text,
    body,
    status,
    status_label,
    status_id,
    category,
    itilcategory_label,
    priority,
    priority_label,
    date,
    created_at,
    updated_at,
    requester,
    users,
  } = ticket;

  // Use correct field for description (try multiple possible fields)
  const ticketDescription =
    description ||
    content ||
    content_text ||
    body ||
    name ||
    title ||
    "No description provided";

  // Use correct field names from ticket object
  const ticketStatus =
    localTicketStatus ||
    status ||
    status_label ||
    (status_id === 1
      ? "New"
      : status_id === 2
      ? "Processing (assigned)"
      : status_id === 3
      ? "Pending"
      : status_id === 4
      ? "Solved"
      : status_id === 5
      ? "Closed"
      : "Unknown");
  const ticketCategory = category || itilcategory_label || "Uncategorized";
  const ticketPriority = priority || priority_label || "Medium";
  const ticketCreatedAt = created_at || date;
  const ticketUpdatedAt = updated_at;
  const ticketRequester =
    requester || users?.full_name || users?.email || "Unknown";

  const statusBadge = getStatusBadgeClass(ticketStatus);
  const priorityBadge = getPriorityBadgeClass(priority || 3);

  // Check if ticket is already resolved (use local status if updated)
  const currentStatus = ticketStatus;
  const isResolved =
    currentStatus?.toLowerCase().includes("solved") ||
    currentStatus?.toLowerCase().includes("resolved") ||
    currentStatus?.toLowerCase().includes("closed");

  // Check if current user can resolve this ticket
  const user = getUser();
  const canResolve = canUserResolveTicket(user, ticket);

  // Debug logging to help diagnose button visibility
  useEffect(() => {
    const isAssigned = ticket._users_id_assign || ticket.assigned_to_user_id || ticket.assigned_to;
    console.log("EnhancedTicketDetail - Button visibility check:", {
      ticketId: id,
      status: currentStatus,
      isResolved,
      canResolve,
      isSolman: ticket._is_solman || ticket._source === "solman",
      user: {
        user_id: user?.user_id,
        role: user?.role,
        team_id: user?.team_id,
        email: user?.email,
        username: user?.username,
      },
      ticket: {
        _groups_assign_id: ticket._groups_assign_id,
        group_assigned_id: ticket.group_assigned_id,
        category: ticket.category,
        itilcategory_id: ticket.itilcategory_id,
        _users_id_assign: ticket._users_id_assign,
        assigned_to_user_id: ticket.assigned_to_user_id,
        assigned_to: ticket.assigned_to,
        isAssigned: isAssigned,
      },
      willShowResolveButton: !isResolved && canResolve,
    });
  }, [id, currentStatus, isResolved, canResolve, user, ticket]);

  const handleResolveClick = (e) => {
    e.preventDefault();
    e.stopPropagation();
    console.log("Resolve button clicked, opening resolution modal");
    setShowResolutionModal(true);
  };

  const handleResolutionSuccess = (updatedTicket) => {
    setShowResolutionModal(false);

    // Update local status immediately so resolve button disappears right away
    const resolvedStatus =
      updatedTicket.status || updatedTicket.status_label || "Solved";
    setLocalTicketStatus(resolvedStatus);

    // Update ticket state via callback so parent component is notified
    if (onTicketUpdated) {
      const resolvedTicket = {
        ...ticket,
        ...updatedTicket,
        status: resolvedStatus,
        status_label: resolvedStatus,
      };
      onTicketUpdated(resolvedTicket);
    }
  };

  const handleCreateKB = (resolvedTicket, resolutionSteps) => {
    console.log("handleCreateKB called with:", {
      resolvedTicket,
      resolutionSteps,
    });

    // Store ticket with resolution steps for KB creation FIRST
    const ticketWithResolution = {
      ...resolvedTicket,
      resolution_notes:
        resolutionSteps ||
        resolvedTicket.resolution_notes ||
        resolvedTicket.resolution,
      resolution:
        resolutionSteps ||
        resolvedTicket.resolution ||
        resolvedTicket.resolution_notes,
      status: resolvedTicket.status || resolvedTicket.status_label || "Solved",
    };

    console.log("handleCreateKB: Setting kbTicket to:", ticketWithResolution);

    // Set kbTicket FIRST - this will trigger the useEffect to open the modal
    setKbTicket(ticketWithResolution);

    // Update local ticket status to hide resolve button (without calling onTicketUpdated)
    // This prevents the modal from closing
    setLocalTicketStatus("Solved");

    // DON'T call onTicketUpdated here - it would close the modal
    // We'll update it after KB article is successfully created

    // Close the resolution modal if it's still open
    setShowResolutionModal(false);
  };

  const handleKBSuccess = (article) => {
    setShowKBModal(false);
    setKbTicket(null);
    console.log("KB Article created:", article);

    // Update parent component with resolved ticket status
    if (onTicketUpdated) {
      const resolvedTicket = {
        ...ticket,
        status: ticketStatus || "Solved",
        status_label: ticketStatus || "Solved",
      };
      onTicketUpdated(resolvedTicket);
    }

    // Close the ticket details window after a short delay to allow state updates
    setTimeout(() => {
      onClose();
    }, 300);
  };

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
        ticketRequester?.split("@")[0]?.replace(/\./g, " ") ||
        ticketRequester ||
        "Unknown"
      }`,
      timestamp: ticketCreatedAt,
      icon: "📝",
    },
    {
      label: `Status: ${ticketStatus}`,
      detail: "Current ticket status",
      timestamp: ticketCreatedAt,
      icon: "🔄",
    },
    {
      label: `Category: ${ticketCategory}`,
      detail: "Ticket category assigned",
      timestamp: ticketCreatedAt,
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
                  {ticketStatus}
                </span>
                {ticketPriority && (
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-semibold backdrop-blur-sm border ${priorityBadge}`}
                  >
                    Priority {ticketPriority}
                  </span>
                )}
              </div>
              <div className="flex items-start gap-4">
                <div className="flex-1 min-w-0">
                  <h1 className="text-2xl font-bold text-gray-900 truncate pr-4">
                    {title || name}
                  </h1>
                  {ticketCategory && (
                    <p className="text-gray-600 text-sm mt-2">
                      {ticketCategory}
                    </p>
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
                    <InfoRow label="Status" value={ticketStatus} />
                    {ticketPriority && (
                      <InfoRow label="Priority" value={ticketPriority} />
                    )}
                    <InfoRow label="Category" value={ticketCategory} />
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
                        {formatDate(ticketCreatedAt)}
                      </p>
                    </div>
                  </div>
                </div>

                {/* SLA Status Card - Only show for GLPI tickets, not Solman */}
                {source !== "Solman" && source !== "solman" && (
                  <SlaStatusCard ticketId={id} />
                )}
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
                    {ticketDescription &&
                    ticketDescription !== "No description provided" ? (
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
                          {ticketDescription}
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
            Last updated: {formatDate(ticketUpdatedAt)}
          </p>
          <div className="flex items-center gap-3">
            {!isResolved && canResolve && (
              <button
                onClick={handleResolveClick}
                className="px-6 py-2 bg-green-600 hover:bg-green-700 backdrop-blur-xl border border-green-700 text-white rounded-xl transition-all text-sm font-medium shadow-xl hover:shadow-2xl ring-2 ring-green-400/40 flex items-center gap-2"
              >
                <CheckCircle className="w-4 h-4" />
                Resolve Ticket
              </button>
            )}
            <button
              onClick={onClose}
              className="px-6 py-2 bg-white/50 hover:bg-white/60 backdrop-blur-xl border border-white/70 text-gray-700 rounded-xl transition-all text-sm font-medium shadow-xl hover:shadow-2xl ring-2 ring-white/40"
            >
              Close
            </button>
          </div>
        </div>
      </motion.div>

      {/* Resolution Form Modal */}
      {showResolutionModal && (
        <ResolutionFormModal
          ticket={ticket}
          isOpen={showResolutionModal}
          onClose={() => setShowResolutionModal(false)}
          onSuccess={handleResolutionSuccess}
          onCreateKB={handleCreateKB}
          ticketSource={source}
        />
      )}

      {/* KB Creation Modal */}
      {kbTicket && (
        <CreateKBFromTicketModal
          ticketId={kbTicket.id}
          isOpen={showKBModal}
          onClose={() => {
            console.log("Closing KB modal");
            setKbTicket(null); // This will trigger useEffect to close the modal
          }}
          onSuccess={handleKBSuccess}
          ticketSource={source}
          ticketData={kbTicket}
          resolutionSteps={kbTicket.resolution_notes || kbTicket.resolution}
        />
      )}
    </motion.div>
  );
}
