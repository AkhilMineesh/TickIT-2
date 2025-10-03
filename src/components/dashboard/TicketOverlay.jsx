export default function TicketOverlay({ ticket, onClose }) {
  const getStatusInfo = (status) => {
    // Map string status to numeric keys
    const statusMap = {
      'Open': { label: 'Open', color: 'bg-red-100 text-red-800', icon: '🆕' },
      'In Progress': { label: 'In Progress', color: 'bg-blue-100 text-blue-800', icon: '🔄' },
      'Pending': { label: 'Pending', color: 'bg-yellow-100 text-yellow-800', icon: '⏸️' },
      'Resolved': { label: 'Resolved', color: 'bg-green-100 text-green-800', icon: '✅' },
      'Closed': { label: 'Closed', color: 'bg-gray-100 text-gray-800', icon: '🔒' },
    }
    return statusMap[status] || { label: 'Unknown', color: 'bg-gray-100 text-gray-800', icon: '❓' }
  }

  const getPriorityInfo = (priority) => {
    const priorityMap = {
      1: { label: 'Very Low', color: 'bg-gray-100 text-gray-800', icon: '🔹' },
      2: { label: 'Low', color: 'bg-blue-100 text-blue-800', icon: '🔸' },
      3: { label: 'Medium', color: 'bg-green-100 text-green-800', icon: '🔶' },
      4: { label: 'High', color: 'bg-orange-100 text-orange-800', icon: '🔺' },
      5: { label: 'Very High', color: 'bg-red-100 text-red-800', icon: '🔻' },
      6: { label: 'Major', color: 'bg-purple-100 text-purple-800', icon: '🚨' },
    }
    return priorityMap[priority] || { label: 'Medium', color: 'bg-green-100 text-green-800', icon: '🔶' }
  }

  const getUrgencyInfo = (urgency) => {
    const urgencyMap = {
      1: { label: 'Very Low', color: 'bg-gray-50 text-gray-500', icon: '🐌' },
      2: { label: 'Low', color: 'bg-gray-50 text-blue-500', icon: '🚶' },
      3: { label: 'Medium', color: 'bg-gray-50 text-green-500', icon: '🚗' },
      4: { label: 'High', color: 'bg-gray-50 text-orange-500', icon: '🚑' },
      5: { label: 'Very High', color: 'bg-gray-50 text-red-500', icon: '🔥' },
    }
    return urgencyMap[urgency] || { label: 'Medium', color: 'bg-gray-50 text-green-500', icon: '🚗' }
  }

  const statusInfo = getStatusInfo(ticket.status)
  const priorityInfo = getPriorityInfo(ticket.priority)
  const urgencyInfo = getUrgencyInfo(ticket.urgency)

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-white-600 rounded-md bg-clip-padding backdrop-filter backdrop-blur-lg bg-opacity-100 p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-hidden flex flex-col">
        
        {/* Header */}
        <div className="flex justify-between items-center p-5 border-b text-black">
          <div>
            <h2 className="text-2xl font-bold">{ticket.name}</h2>
            <p className="text-sm">Ticket #{ticket.id}</p>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-black transition-transform duration-200 hover:scale-110 cursor-pointer"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12"/>
            </svg>
          </button>
        </div>

        {/* Status / Priority / Urgency Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-5">
          {[statusInfo, priorityInfo, urgencyInfo].map((info, i) => (
            <div
              key={i}
              className={`flex items-center gap-4 p-4 rounded-xl shadow hover:shadow-lg transition-shadow bg-gradient-to-b from-gray-50 to-white`}
            >
              <span className="text-3xl">{info.icon}</span>
              <div>
                <p className="text-sm text-black">{['Status', 'Priority', 'Urgency'][i]}</p>
                <p className="font-semibold text-black">{info.label}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Details */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 p-5 flex-1 overflow-y-auto pt-0">
          {/* Left Column */}
          <div className="space-y-6 text-black ">
            <div>
              <h3 className="text-lg font-semibold mb-2">📝 Description</h3>
              <div className="bg-gradient-to-b from-gray-50 to-white p-4 rounded-xl shadow-sm">
                <p className="whitespace-pre-wrap">{ticket.content}</p>
              </div>
            </div>
            <div>
              <h3 className="text-lg font-semibold mb-2">🏷️ Category</h3>
              <div className="bg-gradient-to-b from-gray-50 to-white p-4 rounded-xl shadow-sm">
                <p>{ticket.category}</p>
              </div>
            </div>
          </div>

          {/* Right Column */}
          <div className="space-y-6 text-black">
            <div>
              <h3 className="text-lg font-semibold mb-2">👥 Assignment</h3>
              <div className="bg-gradient-to-b from-gray-50 to-white p-4 rounded-xl shadow-sm">
                <div className="flex justify-between">
                  <span className="font-medium">{ticket.assigned_team}</span>
                </div>
              </div>
            </div>
            <div>
              <h3 className="text-lg font-semibold mb-2">📅 Timeline</h3>
              <div className="bg-gradient-to-b from-gray-50 to-white p-4 rounded-xl shadow-sm grid grid-cols-2 gap-2">
                <div>
                  <span className="text-black text-sm">Created:</span>
                  <p className="font-medium">{new Date(ticket.created_at).toLocaleString()}</p>
                </div>
                <div>
                  <span className="text-black text-sm">Last Updated:</span>
                  <p className="font-medium">{new Date(ticket.updated_at || ticket.created_at).toLocaleString()}</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="p-5 border-t flex justify-center">
          {/* <button className="flex-1 bg-blue-600 text-white py-2 rounded-xl hover:bg-blue-700 transition-colors shadow">
            Update Status
          </button> */}
          <button className="flex  pl-3 pr-3 bg-blue-500 text-white py-2 rounded-xl hover:bg-blue-600 transition-colors duration-200 shadow cursor-pointer">
            Add Comment
          </button>
          {/* <button className="flex-1 bg-gray-600 text-white py-2 rounded-xl hover:bg-gray-700 transition-colors shadow">
            Assign to Me
          </button> */}
        </div>
      </div>
    </div>
  )
}
