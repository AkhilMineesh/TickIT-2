export default function TicketStats({ stats, loading }) {
    const statCards = [
      {
        title: 'Open Tickets',
        value: stats.open,
        color: 'bg-yellow-500',
        textColor: 'text-yellow-600',
        borderColor: 'border-yellow-200',
        description: 'New tickets awaiting assignment'
      },
      {
        title: 'In Progress',
        value: stats.inProgress,
        color: 'bg-blue-500',
        textColor: 'text-blue-600',
        borderColor: 'border-blue-200',
        description: 'Tickets currently being worked on'
      },
      {
        title: 'Resolved',
        value: stats.resolved,
        color: 'bg-green-500',
        textColor: 'text-green-600',
        borderColor: 'border-green-200',
        description: 'Tickets solved this month'
      }
    ]
  
    return (
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-3 gap-6 mb-8">
        {statCards.map((stat, index) => (
          <div
            key={index}
            className={`bg-white rounded-xl shadow-sm border ${stat.borderColor} p-6 hover:shadow-md transition-shadow duration-200`}
          >
            <div className="flex items-center justify-between">
              <div>
                <p className={`text-sm font-medium ${stat.textColor}`}>
                  {stat.title}
                </p>
                <p className="text-3xl font-bold text-gray-900 mt-2">
                  {loading ? '...' : stat.value}
                </p>
                <p className="text-sm text-gray-500 mt-1">
                  {stat.description}
                </p>
              </div>
              {/* <div className={`w-12 h-12 rounded-full ${stat.color} bg-opacity-10 flex items-center justify-center`}>
                <div className={`w-8 h-8 rounded-full ${stat.color} flex items-center justify-center`}>
                  <span className="text-white font-bold text-sm">
                    {stat.title.charAt(0)}
                  </span>
                </div>
              </div> */}
            </div>
            <div className="mt-4">
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div 
                  className={`h-2 rounded-full ${stat.color} transition-all duration-500`}
                  style={{ 
                    width: loading ? '0%' : `${(stat.value / stats.total) * 100}%` 
                  }}
                ></div>
              </div>
            </div>
          </div>
        ))}
      </div>
    )
  }