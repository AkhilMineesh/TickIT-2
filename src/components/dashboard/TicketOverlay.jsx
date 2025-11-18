import ReactMarkdown from "react-markdown";

const statusConfig = {
  // Open: "bg-blue-100 text-blue-700 border border-blue-200",
  "In Progress": "bg-amber-100 text-amber-700 border border-amber-200",
  Pending: "bg-violet-100 text-violet-700 border border-violet-200",
  // Resolved: "bg-gray-100 text-gray-700 border border-gray-200",
  Closed: "bg-gray-100 text-gray-700 border border-purple-200",
  New: "bg-blue-100 text-blue-700 border border-blue-200",
  // "Processing (assigned)": "bg-blue-100 text-blue-700 border border-blue-200",
  // "Processing (planned)": "bg-blue-100 text-blue-700 border border-blue-200",
  Solved: "bg-green-100 text-green-700 border border-green-200",
};

const priorityConfig = {
  1: "bg-red-100 text-red-700 border border-red-200",
  2: "bg-orange-100 text-orange-700 border border-orange-200",
  3: "bg-yellow-100 text-yellow-700 border border-yellow-200",
  4: "bg-blue-100 text-blue-700 border border-blue-200",
  5: "bg-gray-100 text-gray-700 border border-gray-200",
  6: "bg-gray-100 text-gray-700 border border-gray-200",
};

const getStatusBadgeClass = (status) => {
  if (!status) return statusConfig.Open;
  if (statusConfig[status]) return statusConfig[status];

  const normalized = status.toLowerCase();

  if (normalized.includes("new") || normalized.includes("open"))
    return statusConfig.New || statusConfig.Open;

  if (
    normalized.includes("progress") ||
    normalized.includes("processing") ||
    normalized.includes("assigned") ||
    normalized.includes("planned")
  )
    return statusConfig["Processing (assigned)"] || statusConfig["In Progress"];

  if (normalized.includes("solved") || normalized.includes("resolved"))
    return statusConfig.Solved || statusConfig.Resolved;

  if (normalized.includes("closed")) return statusConfig.Closed;
  if (normalized.includes("pending")) return statusConfig.Pending;

  return statusConfig.Open;
};

const formatDateTime = (value) => {
  try {
    return new Date(value).toLocaleString();
  } catch {
    return value ?? "-";
  }
};

const getRequesterInitial = (name) => {
  return name?.[0]?.toUpperCase() ?? "?";
};

const extractNameFromEmail = (email) => {
  if (!email) return "Unknown";
  const namePart = email.split('@')[0];
  return namePart.split('.').map(word => 
    word.charAt(0).toUpperCase() + word.slice(1)
  ).join(' ');
};

const InfoCard = ({ children, className = "" }) => (
  <div className={`bg-white border border-gray-200 rounded-xl p-4 shadow-sm ${className}`}>
    {children}
  </div>
);

const InfoRow = ({ label, value, className = "" }) => (
  <div className={`flex justify-between items-start py-2 ${className}`}>
    <span className="text-sm font-medium text-gray-600 flex-shrink-0 pr-4">{label}</span>
    <span className="text-sm text-gray-900 text-right font-semibold">{value || "N/A"}</span>
  </div>
);

export default function TicketOverlay({ ticket, onClose }) {
  if (!ticket) return null;

  // Extract necessary data from ticket_details schema
  const {
    id,
    name,
    content,
    status_label,
    requesttypes_label,
    urgency_label,
    impact_label,
    priority_id,
    priority_label,
    itilcategory_label,
    _groups_assign_label,
    type_label,
    created_at,
    updated_at,
    users // joined from FK relationship
  } = ticket;

  const status = status_label || "Open";
  const category = itilcategory_label || "";
  const assignedTeam = _groups_assign_label || "";

  // Pull requester details from joined users table
  const requesterName = users?.full_name || "Unknown User";
  const requesterEmail = users?.email || "unknown@example.com";

  const requesterInitial = getRequesterInitial(requesterName);
  const statusBadge = getStatusBadgeClass(status);
  const priorityBadge = priorityConfig[priority_id] || priorityConfig[3];


  const timeline = [
    {
      label: "Ticket created",
      detail: `Submitted by ${requesterName}`,
      timestamp: created_at,
      icon: "📝",
    },
    {
      label: `Assigned to ${assignedTeam || "Unassigned"}`,
      detail: "Team assignment completed",
      timestamp: created_at,
      icon: "👥",
    },
    {
      label: `Status updated to ${status}`,
      detail: "System update",
      timestamp: updated_at || created_at,
      icon: "🔄",
    },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm px-4 py-6">
      <div className="w-full max-w-6xl h-[95vh] bg-white rounded-2xl shadow-xl overflow-hidden flex flex-col">
        {/* Enhanced Header */}
        <div className="bg-gradient-to-r from-gray-50 to-white border-b border-gray-200 px-6 py-4">
          <div className="flex items-start justify-between">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-3 mb-2">
                <span className="text-xs font-semibold text-gray-500 bg-gray-100 px-2 py-1 rounded">
                  TICKET #{id}
                </span>
                <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${statusBadge}`}>
                  {status}
                </span>
                <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${priorityBadge}`}>
                  {priority_label || `Priority ${priority_id}`}
                </span>
              </div>
              <h1 className="text-xl font-bold text-gray-900 truncate pr-4">
                {name}
              </h1>
              <div className="flex items-center gap-2 mt-2 text-sm text-gray-600">
                <span className="font-medium">{category}</span>
                <span className="text-gray-300">•</span>
                <span>{assignedTeam}</span>
                {/* <span className="text-gray-300">•</span>
                <span className="text-gray-500">{requesterEmail}</span> */}
              </div>
            </div>

            <button
              onClick={onClose}
              className="cursor-pointer active:scale-90 flex-shrink-0 w-8 h-8 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center text-gray-500 hover:text-gray-700 transition-all duration-200"
            >
              ✕
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-hidden grid grid-cols-1 lg:grid-cols-[380px_minmax(0,1fr)]">
          {/* Left Column - Enhanced Details */}
          <div className="border-r border-gray-200 p-6 overflow-y-auto bg-gray-50/30">
            <div className="space-y-6">
              {/* Requester Card */}
              {/* <InfoCard>
                <div className="flex items-center gap-4">
                  <div className="w-14 h-14 rounded-full bg-gradient-to-br from-blue-100 to-blue-50 border border-blue-200 flex items-center justify-center text-lg font-bold text-blue-700">
                    {requesterInitial}
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="font-semibold text-gray-900 text-sm truncate">
                      {requesterName}
                    </h3>
                    <p className="text-sm text-gray-500 truncate">{requesterEmail}</p>
                    <p className="text-xs text-gray-400 mt-1">Requester</p>
                  </div>
                </div>
              </InfoCard> */}

              {/* Description Card */}
              <InfoCard>
                <h3 className="font-semibold text-gray-900 text-sm mb-3">
                  Description
                </h3>
                <div className="prose prose-sm max-w-none text-gray-700 bg-gray-50 rounded-lg p-3 border border-gray-100">
                  <ReactMarkdown>
                    {content?.trim() || (
                      <span className="text-gray-400 italic">No description provided</span>
                    )}
                  </ReactMarkdown>
                </div>
              </InfoCard>

              {/* Ticket Details Card */}
              <InfoCard>
                <h3 className="font-semibold text-gray-900 text-sm mb-4 pb-2 border-b border-gray-100">
                  Ticket Details
                </h3>
                <div className="space-y-1">
                  <InfoRow label="Request Type" value={requesttypes_label} />
                  <InfoRow label="Category" value={category} />
                  <InfoRow label="Type" value={type_label} />
                  <InfoRow label="Assigned Team" value={assignedTeam} />
                  <InfoRow label="Urgency" value={urgency_label} />
                  <InfoRow label="Impact" value={impact_label} />
                </div>
              </InfoCard>

              {/* Timeline Card */}
              <InfoCard>
                <h3 className="font-semibold text-gray-900 text-sm mb-4 pb-2 border-b border-gray-100">
                  Dates & Times
                </h3>
                <div className="space-y-3">
                  <div className="flex justify-between items-center py-1">
                    <div>
                      <p className="text-sm font-medium text-gray-900">Created</p>
                      <p className="text-xs text-gray-500">Date opened</p>
                    </div>
                    <span className="text-sm text-gray-600 font-medium">
                      {formatDateTime(created_at)}
                    </span>
                  </div>
                  <div className="flex justify-between items-center py-1">
                    <div>
                      <p className="text-sm font-medium text-gray-900">Last Updated</p>
                      <p className="text-xs text-gray-500">Latest activity</p>
                    </div>
                    <span className="text-sm text-gray-600 font-medium">
                      {formatDateTime(updated_at)}
                    </span>
                  </div>
                </div>
              </InfoCard>

              
            </div>
          </div>

          {/* Right Column - Enhanced Timeline */}
          <div className="p-6 overflow-y-auto bg-white z-2">
            <div className="max-w-2xl mx-auto">
              <div className="mb-6">
                <h2 className="text-lg font-bold text-gray-900 mb-2">Activity Timeline</h2>
                <p className="text-sm text-gray-500">Recent updates and status changes</p>
              </div>

              <div className="space-y-4">
                {timeline.map((event, idx) => (
                  <div key={idx} className="relative flex gap-4 group">
                    {/* Timeline line */}
                    {idx !== timeline.length - 1 && (
                      <div className="absolute left-5 top-8 bottom-0 w-0.5 bg-gray-200 group-last:hidden" />
                    )}
                    
                    {/* Icon */}
                    <div className="flex-shrink-0 w-10 h-10 rounded-full bg-blue-50 border border-blue-100 flex items-center justify-center text-sm">
                      {event.icon}
                    </div>

                    {/* Content */}
                    <div className="flex-1 min-w-0 bg-white rounded-lg border border-gray-200 p-4 hover:shadow-sm transition-shadow duration-200">
                      <div className="flex items-start justify-between mb-1">
                        <h4 className="font-semibold text-gray-900 text-sm">
                          {event.label}
                        </h4>
                        <span className="text-xs text-gray-400 font-medium flex-shrink-0 ml-2">
                          {formatDateTime(event.timestamp)}
                        </span>
                      </div>
                      <p className="text-sm text-gray-600 mb-2">{event.detail}</p>
                      <div className="flex items-center gap-2 text-xs text-gray-400">
                        <span>System</span>
                        <span>•</span>
                        <span>Automatic update</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Additional Info Section */}
              <div className="mt-8 p-4 bg-amber-50 border border-amber-200 rounded-lg">
                <div className="flex items-start gap-3">
                  <div className="flex-shrink-0 w-5 h-5 text-amber-600">💡</div>
                  <div>
                    <h4 className="font-semibold text-amber-800 text-sm mb-1">
                      Need Help?
                    </h4>
                    <p className="text-amber-700 text-sm">
                      Contact the support team if you need immediate assistance with this ticket.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}