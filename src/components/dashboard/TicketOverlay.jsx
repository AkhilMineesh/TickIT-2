import ReactMarkdown from "react-markdown";

const statusConfig = {
  Open: "bg-green-100 text-green-700",
  "In Progress": "bg-blue-100 text-blue-700",
  Pending: "bg-amber-100 text-amber-700",
  Resolved: "bg-gray-100 text-gray-700",
  Closed: "bg-purple-100 text-purple-700",
};

const priorityConfig = {
  5: { label: "Critical", color: "text-red-600", bg: "bg-red-50" },
  4: { label: "High", color: "text-orange-600", bg: "bg-orange-50" },
  3: { label: "Medium", color: "text-amber-600", bg: "bg-amber-50" },
  2: { label: "Low", color: "text-green-600", bg: "bg-green-50" },
  1: { label: "Minimal", color: "text-slate-600", bg: "bg-slate-50" },
};

const softButtonClasses =
  "px-3 py-2 rounded-xl border border-gray-200 text-sm font-medium text-gray-700 bg-white shadow-sm hover:shadow transition cursor-pointer";

const defaultTimeline = (ticket) => {
  const requesterLabel =
    ticket._users_requester_label || ticket.requester || "Unknown";
  const assignedTeam =
    ticket._groups_assign_label || ticket.assigned_team || "Unassigned";
  const status = ticket.status_label || ticket.status || "Open";

  return [
    {
      label: "Ticket created",
      detail: `Submitted by ${ticket.requester_name ?? requesterLabel}`,
      timestamp: ticket.created_at,
    },
    {
      label: `Assigned to ${assignedTeam}`,
      detail: ticket.assigned_engineer
        ? `${ticket.assigned_engineer} acknowledged`
        : "Auto-assignment completed",
      timestamp: ticket.created_at,
    },
    {
      label: `Status changed to ${status}`,
      detail: "Status sync from GLPI",
      timestamp: ticket.updated_at ?? ticket.created_at,
    },
  ];
};

const defaultConversation = [
  {
    author: "Network Team",
    role: "support",
    message: "Hi! We see the VPN issue and are tracing the tunnel now.",
    time: "09:32 AM",
  },
  {
    author: "You",
    role: "employee",
    message: "Thanks—please let me know if you need more logs.",
    time: "09:34 AM",
  },
];

const defaultAttachments = [
  { name: "vpn-client.log", size: "420 KB" },
  { name: "speedtest.png", size: "210 KB" },
];

const formatDateTime = (value) => {
  try {
    return new Date(value).toLocaleString();
  } catch {
    return value ?? "-";
  }
};

const formatCountdown = (dueDate) => {
  const diff = new Date(dueDate).getTime() - Date.now();
  const hours = Math.floor(Math.abs(diff) / (1000 * 60 * 60));
  const minutes = Math.floor((Math.abs(diff) % (1000 * 60 * 60)) / (1000 * 60));
  return diff >= 0
    ? `${hours}h ${minutes}m left`
    : `-${hours}h ${minutes}m (breached)`;
};

export default function TicketOverlay({ ticket, onClose }) {
  if (!ticket) return null;

  // Map database schema fields with fallback to legacy fields for backward compatibility
  const status = ticket.status_label || ticket.status || "Open";
  const category = ticket.itilcategory_label || ticket.category || "";
  const assignedTeam =
    ticket._groups_assign_label || ticket.assigned_team || "";
  const requesterLabel =
    ticket._users_requester_label || ticket.requester || "";
  const priorityId = ticket.priority_id || ticket.priority || 3;
  const urgencyId = ticket.urgency_id || ticket.urgency;
  const impactId = ticket.impact_id;
  const requestType = ticket.requesttypes_label || "";
  const impactLabel = ticket.impact_label || "";
  const typeLabel = ticket.type_label || "";
  const urgencyLabel = ticket.urgency_label || "";

  const requesterName =
    ticket.requester_name ||
    requesterLabel?.split("@")[0]?.replace(".", " ") ||
    requesterLabel ||
    "Unknown requester";
  const requesterInitial = requesterName?.[0]?.toUpperCase() ?? "?";

  const priorityMeta = priorityConfig[priorityId] ?? priorityConfig[3];
  const statusBadge = statusConfig[status] ?? statusConfig.Open;

  const createdAt = ticket.created_at ?? Date.now();
  const updatedAt = ticket.updated_at ?? createdAt;

  const slaDueAt =
    ticket.sla_due_at ||
    new Date(new Date(createdAt).getTime() + 4 * 60 * 60 * 1000).toISOString();
  const slaProgress =
    typeof ticket.sla_progress === "number"
      ? ticket.sla_progress
      : Math.min(
          1,
          Math.max(
            0,
            (Date.now() - new Date(createdAt).getTime()) /
              (new Date(slaDueAt).getTime() - new Date(createdAt).getTime() ||
                1)
          )
        );

  const slaPercent = Math.round(slaProgress * 100);
  const countdownText = formatCountdown(slaDueAt);
  const countdownClass =
    slaPercent >= 90
      ? "bg-red-100 text-red-700"
      : slaPercent >= 70
      ? "bg-orange-100 text-orange-700"
      : "bg-green-100 text-green-700";

  const timeline = ticket.timeline ?? defaultTimeline(ticket);
  const conversation = ticket.conversation ?? defaultConversation;
  const attachments = ticket.attachments ?? defaultAttachments;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm px-4 py-10">
      <div className="w-full max-w-6xl h-[90vh] bg-white rounded-3xl shadow-2xl overflow-hidden flex flex-col">
        {/* Header */}
        <div className="border-b border-gray-100 px-8 py-6 space-y-4">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs uppercase tracking-wide text-gray-400">
                Ticket #{ticket.id}
              </p>
              <h2 className="text-2xl font-semibold text-gray-900 mt-1">
                {ticket.name}
              </h2>
              <div className="flex flex-wrap items-center gap-3 mt-3 text-sm text-gray-500">
                <span className="font-medium text-gray-900">{category}</span>
                <span>•</span>
                <span>{assignedTeam}</span>
                <span>•</span>
                <span>{requesterLabel}</span>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <span
                className={`px-3 py-1 rounded-full text-sm font-medium ${statusBadge}`}
              >
                {status}
              </span>
              <button
                onClick={onClose}
                className="p-2 rounded-full hover:bg-gray-100 text-gray-500 hover:text-gray-800 transition"
                aria-label="Close ticket overlay"
              >
                ✕
              </button>
            </div>
          </div>

          {/* Status actions */}
          <div className="flex flex-wrap gap-3">
            {[
              "Mark as Resolved",
              "Reopen Ticket",
              "Request Update",
              "Add Note",
            ].map((label) => (
              <button key={label} className={softButtonClasses}>
                {label}
              </button>
            ))}
          </div>

          {/* SLA & progress strip */}
          <div className="grid gap-4 md:grid-cols-3">
            <div className="p-4 rounded-2xl border border-gray-100 bg-gray-50">
              <p className="text-xs uppercase tracking-wide text-gray-500 mb-2">
                SLA Progress
              </p>
              <div className="flex items-center justify-between text-sm font-medium">
                <span className="text-gray-900">{slaPercent}%</span>
                <span
                  className={`px-2 py-1 rounded-full text-xs font-semibold ${countdownClass}`}
                >
                  {countdownText}
                </span>
              </div>
              <div className="h-2 w-full bg-white rounded-full mt-3 overflow-hidden">
                <div
                  className={`h-full rounded-full ${
                    slaPercent >= 90
                      ? "bg-red-500"
                      : slaPercent >= 70
                      ? "bg-orange-500"
                      : "bg-green-500"
                  }`}
                  style={{ width: `${slaPercent}%` }}
                />
              </div>
              <p className="text-xs text-gray-500 mt-2">
                Due by {formatDateTime(slaDueAt)}
              </p>
            </div>

            <div className="p-4 rounded-2xl border border-gray-100 bg-white">
              <p className="text-xs uppercase tracking-wide text-gray-500 mb-2">
                Time Tracking
              </p>
              <div className="flex items-center justify-between text-sm">
                <div>
                  <p className="text-gray-400 text-xs">Started</p>
                  <p className="text-gray-900 font-semibold">
                    {new Date(createdAt).toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </p>
                </div>
                <div className="text-gray-300">→</div>
                <div>
                  <p className="text-gray-400 text-xs">Deadline</p>
                  <p className="text-gray-900 font-semibold">
                    {new Date(slaDueAt).toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </p>
                </div>
              </div>
              <p className="text-xs text-gray-500 mt-3">
                Updated {formatDateTime(updatedAt)}
              </p>
            </div>

            <div className="p-4 rounded-2xl border border-gray-100 bg-white flex items-center gap-4">
              <div className={`p-3 rounded-2xl ${priorityMeta.bg}`}>
                <span className={`text-xl ${priorityMeta.color}`}>⚡</span>
              </div>
              <div>
                <p className="text-xs uppercase tracking-wide text-gray-500">
                  Priority
                </p>
                <p className={`text-base font-semibold ${priorityMeta.color}`}>
                  {priorityMeta.label}
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="flex-1 overflow-hidden grid grid-cols-1 lg:grid-cols-[360px_minmax(0,1fr)]">
          {/* Left column */}
          <div className="border-r border-gray-100 px-8 py-6 overflow-y-auto">
            <div className="space-y-8">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-full bg-gray-200 flex items-center justify-center text-lg font-semibold text-gray-700">
                  {requesterInitial}
                </div>
                <div>
                  <p className="font-semibold text-gray-900">{requesterName}</p>
                  <p className="text-sm text-gray-500">{requesterLabel}</p>
                </div>
              </div>

              <div className="space-y-4 text-sm text-gray-600">
                <div className="flex justify-between">
                  <span className="text-gray-500">Request Type</span>
                  <span className="font-medium text-gray-900">
                    {requestType || "N/A"}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Category</span>
                  <span className="font-medium text-gray-900">
                    {category || "N/A"}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Type</span>
                  <span className="font-medium text-gray-900">
                    {typeLabel || "N/A"}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Assigned team</span>
                  <span className="font-medium text-gray-900">
                    {assignedTeam || "Unassigned"}
                  </span>
                </div>
                <div
                  className="flex justify-between"
                  title={ticket.engineer_availability ?? "On shift"}
                >
                  <span className="text-gray-500">Assigned engineer</span>
                  <span className="font-medium text-gray-900">
                    {ticket.assigned_engineer ?? "Unassigned"}
                  </span>
                </div>
                {urgencyLabel && (
                  <div className="flex justify-between">
                    <span className="text-gray-500">Urgency</span>
                    <span className="font-medium text-gray-900">
                      {urgencyLabel} ({urgencyId})
                    </span>
                  </div>
                )}
                {impactLabel && (
                  <div className="flex justify-between">
                    <span className="text-gray-500">Impact</span>
                    <span className="font-medium text-gray-900">
                      {impactLabel} ({impactId})
                    </span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-gray-500">Created</span>
                  <span>{formatDateTime(createdAt)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Updated</span>
                  <span>{formatDateTime(updatedAt)}</span>
                </div>
              </div>

              <div className="border-t border-gray-100 pt-6 space-y-4">
                <div>
                  <p className="text-sm font-medium text-gray-900 mb-2">
                    Attached files
                  </p>
                  <div className="space-y-2">
                    {attachments.map((file) => (
                      <div
                        key={file.name}
                        className="flex items-center justify-between text-sm text-gray-600 border border-gray-100 rounded-xl px-3 py-2"
                      >
                        <div className="flex items-center gap-2">
                          <span className="text-lg">📎</span>
                          <span>{file.name}</span>
                        </div>
                        <span className="text-xs text-gray-400">
                          {file.size}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <p className="text-sm font-medium text-gray-900 mb-2">
                    Description
                  </p>
                  <div className="prose prose-sm text-gray-600 max-w-none bg-gray-50 border border-gray-100 rounded-2xl p-4">
                    <ReactMarkdown>
                      {ticket.content?.trim() || "_No description provided._"}
                    </ReactMarkdown>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Right column */}
          <div className="px-8 py-6 overflow-y-auto bg-gray-50/50">
            <div className="space-y-6">
              <div className="bg-white border border-gray-100 rounded-2xl p-5 shadow-sm">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-semibold text-gray-900">
                    Activity timeline
                  </h3>
                  <span className="text-xs text-gray-400">{assignedTeam}</span>
                </div>
                <div className="relative pl-6">
                  <div className="absolute left-2 top-2 bottom-2 w-px bg-gray-200" />
                  <div className="space-y-6">
                    {timeline.map((event, idx) => (
                      <div key={`${event.label}-${idx}`} className="relative">
                        <div className="absolute -left-[22px] w-3 h-3 rounded-full bg-blue-500 border-2 border-white shadow" />
                        <p className="text-sm font-medium text-gray-900">
                          {event.label}
                        </p>
                        <p className="text-xs text-gray-500">{event.detail}</p>
                        <p className="text-xs text-gray-400 mt-1">
                          {formatDateTime(event.timestamp)}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="bg-white border border-gray-100 rounded-2xl p-5 shadow-sm flex flex-col h-[360px]">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h3 className="font-semibold text-gray-900">
                      Conversation
                    </h3>
                    <p className="text-sm text-gray-500">
                      Collaboration with PowerGrid support
                    </p>
                  </div>
                  <button className="text-sm font-medium text-blue-600 hover:text-blue-700">
                    Add message
                  </button>
                </div>
                <div className="flex-1 overflow-y-auto space-y-4 pr-2">
                  {conversation.map((msg, idx) => (
                    <div
                      key={`${msg.author}-${idx}`}
                      className={`flex ${
                        msg.role === "employee"
                          ? "justify-end"
                          : "justify-start"
                      }`}
                    >
                      <div
                        className={`max-w-[70%] rounded-2xl px-4 py-3 shadow-sm text-sm ${
                          msg.role === "employee"
                            ? "bg-blue-600 text-white rounded-br-none"
                            : "bg-gray-100 text-gray-800 rounded-bl-none"
                        }`}
                      >
                        <p className="font-semibold">{msg.author}</p>
                        <p className="mt-1 leading-relaxed">{msg.message}</p>
                        <p
                          className={`text-xs mt-2 ${
                            msg.role === "employee"
                              ? "text-blue-100"
                              : "text-gray-500"
                          }`}
                        >
                          {msg.time}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
