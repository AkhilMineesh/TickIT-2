export default function TicketOverlay({ ticket, onClose }) {
    const getStatusInfo = (status) => {
      const statusMap = {
        1: { label: 'Open', color: 'bg-red-100 text-red-800', icon: '🆕' },
        2: { label: 'In Progress', color: 'bg-blue-100 text-blue-800', icon: '🔄' },
        3: { label: 'Pending', color: 'bg-yellow-100 text-yellow-800', icon: '⏸️' },
        4: { label: 'Resolved', color: 'bg-green-100 text-green-800', icon: '✅' },
        5: { label: 'Closed', color: 'bg-gray-100 text-gray-800', icon: '🔒' }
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
        6: { label: 'Major', color: 'bg-purple-100 text-purple-800', icon: '🚨' }
      }
      return priorityMap[priority] || { label: 'Medium', color: 'bg-green-100 text-green-800', icon: '🔶' }
    }
  
    const getUrgencyInfo = (urgency) => {
      const urgencyMap = {
        1: { label: 'Very Low', color: 'text-gray-600', icon: '🐌' },
        2: { label: 'Low', color: 'text-blue-600', icon: '🚶' },
        3: { label: 'Medium', color: 'text-green-600', icon: '🚗' },
        4: { label: 'High', color: 'text-orange-600', icon: '🚑' },
        5: { label: 'Very High', color: 'text-red-600', icon: '🔥' }
      }
      return urgencyMap[urgency] || { label: 'Medium', color: 'text-green-600', icon: '🚗' }
    }
  
    const statusInfo = getStatusInfo(ticket.status)
    const priorityInfo = getPriorityInfo(ticket.priority)
    const urgencyInfo = getUrgencyInfo(ticket.urgency)
  
    return (
      <div className="fixed inset-0 bg-white-600 rounded-md bg-clip-padding backdrop-filter backdrop-blur-lg bg-opacity-100 border border-gray-100 flex items-center justify-center p-4 z-50">
        <div className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-hidden">
          {/* Header */}
          <div className="bg-white text-black p-3 pl-6 pr-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-2xl font-bold">Ticket #{ticket.id}</h2>
                <p className="text-black mt-1">{ticket.name}</p>
              </div>
              <button
                onClick={onClose}
                className="text-gray-800 hover:text-black cursor-pointer transition-colors duration-200"
              >
                <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
          </div>
  
          {/* Content */}
          <div className="p-6 overflow-y-auto max-h-[calc(90vh-200px)]">
            {/* Status Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
              <div className="bg-gray-50 rounded-lg p-4 border">
                <div className="flex items-center gap-3">
                  <span className="text-2xl">{statusInfo.icon}</span>
                  <div>
                    <p className="text-sm text-gray-600">Status</p>
                    <p className="font-semibold text-gray-900">{statusInfo.label}</p>
                  </div>
                </div>
              </div>
              <div className="bg-gray-50 rounded-lg p-4 border">
                <div className="flex items-center gap-3">
                  <span className="text-2xl">{priorityInfo.icon}</span>
                  <div>
                    <p className="text-sm text-gray-600">Priority</p>
                    <p className="font-semibold text-gray-900">{priorityInfo.label}</p>
                  </div>
                </div>
              </div>
              <div className="bg-gray-50 rounded-lg p-4 border">
                <div className="flex items-center gap-3">
                  <span className="text-2xl">{urgencyInfo.icon}</span>
                  <div>
                    <p className="text-sm text-gray-600">Urgency</p>
                    <p className="font-semibold text-gray-900">{urgencyInfo.label}</p>
                  </div>
                </div>
              </div>
            </div>
  
            {/* Ticket Details */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Left Column */}
              <div className="space-y-6 text-black">
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-3">📝 Description</h3>
                  <div className="bg-gray-50 rounded-lg p-4 border">
                    <p className="whitespace-pre-wrap">{ticket.content}</p>
                  </div>
                </div>
  
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-3">🏷️ Category</h3>
                  <div className="bg-gray-50 rounded-lg p-4 border">
                    <p className="">{ticket.category}</p>
                  </div>
                </div>
              </div>
            
              {/* Right Column */}
              <div className="space-y-6 text-black">
                <div>
                  <h3 className="text-lg font-semibold mb-3">👥 Assignment</h3>
                  <div className="bg-gray-50 rounded-lg p-4 border space-y-3">
                    <div className="flex justify-between">
                      <span className="">Assigned Team:</span>
                      <span className="font-medium">{ticket.assigned_team}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="">Requester:</span>
                      <span className="font-medium">{ticket.requester}</span>
                    </div>
                  </div>
                </div>
  
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-3">📅 Timeline</h3>
                  <div className="bg-gray-50 rounded-lg p-4 border space-y-3">
                    <div className="flex justify-between">
                      <span className="text-gray-600">Created:</span>
                      <span className="font-medium">
                        {new Date(ticket.created_at).toLocaleString()}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Last Updated:</span>
                      <span className="font-medium">
                        {new Date(ticket.created_at).toLocaleString()}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
              <br></br>
            </div>
            <hr />
                <div>
                  <br></br>
                  {/* <h3 className="text-lg font-semibold text-gray-900 mb-3">⚡ Actions</h3> */}
                  <div className="flex gap-3">
                    <button className="flex-1 bg-blue-600 text-white py-2 px-4 rounded-lg hover:bg-blue-700 transition-colors">
                      Update Status
                    </button>
                    <button className="flex-1 bg-green-600 text-white py-2 px-4 rounded-lg hover:bg-green-700 transition-colors">
                      Add Comment
                    </button>
                    <button className="flex-1 bg-gray-600 text-white py-2 px-4 rounded-lg hover:bg-gray-700 transition-colors">
                      Assign to Me
                    </button>
                  </div>
                </div>
          </div>
        </div>
      </div>
    )
  }