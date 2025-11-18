export default function TicketStats({ stats, loading }) {
  const statCards = [
    {
      title: 'New',
      value: stats.open,
      color: 'bg-green-500',
      textColor: 'text-green-600',
      borderColor: 'border-green-200',
      bgColor: 'bg-green-50',
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
        </svg>
      ),
      description: 'Awaiting assignment',
      trend: '+2 this week'
    },
    {
      title: 'In Progress',
      value: stats.inProgress,
      color: 'bg-blue-500',
      textColor: 'text-blue-600',
      borderColor: 'border-blue-200',
      bgColor: 'bg-blue-50',
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      ),
      description: 'Currently being worked on',
      trend: '+5 this week'
    },
    {
      title: 'Pending',
      value: stats.pending,
      color: 'bg-amber-500',
      textColor: 'text-amber-600',
      borderColor: 'border-amber-200',
      bgColor: 'bg-amber-50',
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      ),
      description: 'Awaiting information',
      trend: '+1 this week'
    },
    {
      title: 'Solved',
      value: stats.resolved,
      color: 'bg-gray-500',
      textColor: 'text-gray-600',
      borderColor: 'border-gray-200',
      bgColor: 'bg-gray-50',
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      ),
      description: 'Solved this month',
      trend: '+12 this week'
    },
    {
      title: 'Closed',
      value: stats.closed,
      color: 'bg-purple-500',
      textColor: 'text-purple-600',
      borderColor: 'border-purple-200',
      bgColor: 'bg-purple-50',
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
        </svg>
      ),
      description: 'Completed and archived',
      trend: '+8 this week'
    }
  ];

  const totalTickets = stats.total || statCards.reduce((sum, stat) => sum + stat.value, 0);

  return (
    <div className="flex flex-row gap-6 mb-8">
      {statCards.map((stat, index) => {
        const percentage = totalTickets > 0 ? (stat.value / totalTickets) * 100 : 0;
        
        return (
          <div
            key={index}
            className={`bg-white/80 backdrop-blur-xl rounded-2xl border ${stat.borderColor} p-6 hover:shadow-lg transition-all duration-300 hover:translate-y-[-2px] group flex-1 min-w-0`}
          >
            {/* Header with Icon and Title */}
            <div className="flex items-center justify-center gap-1 mb-4">
              <div className="flex items-center gap-3">
                <div className={`p-2 rounded-xl ${stat.bgColor} ${stat.textColor} group-hover:scale-110 transition-transform duration-300`}>
                  {stat.icon}
                </div>
                <div>
                  <p className={`text-sm font-semibold ${stat.textColor}`}>
                    {stat.title}
                  </p>
                  <p className="text-xs text-gray-500 mt-1">
                    {stat.description}
                  </p>
                </div>
              </div>
              
              {/* Trend Indicator */}
              <div className={`text-xs text-center px-2 py-1 rounded-full ${stat.bgColor} ${stat.textColor} font-medium`}>
                {stat.trend}
              </div>
            </div>

            {/* Main Value */}
            <div className="flex items-end justify-between mb-4">
              <p className="text-3xl font-bold text-gray-900">
                {loading ? (
                  <div className="h-8 bg-gray-200 rounded animate-pulse w-12"></div>
                ) : (
                  stat.value
                )}
              </p>
              
              {/* Percentage */}
              <div className="text-right">
                <p className="text-2xl font-bold text-gray-700">
                  {loading ? '...' : `${Math.round(percentage)}%`}
                </p>
                <p className="text-xs text-gray-500">of total</p>
              </div>
            </div>

            {/* Progress Bar */}
            <div className="mt-4">
              <div className="flex justify-between text-xs text-gray-500 mb-2">
                <span>Progress</span>
                <span>{Math.round(percentage)}%</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2 overflow-hidden">
                <div 
                  className={`h-2 rounded-full ${stat.color} transition-all duration-1000 ease-out`}
                  style={{ 
                    width: loading ? '0%' : `${percentage}%` 
                  }}
                ></div>
              </div>
            </div>

            {/* Additional Metrics */}
            <div className="flex justify-between items-center mt-4 pt-4 border-t border-gray-100">
              <div className="text-center">
                <p className="text-xs text-gray-500">Avg. Time</p>
                <p className="text-sm font-semibold text-gray-900">
                  {index === 0 ? '2.3h' : 
                   index === 1 ? '4.1h' : 
                   index === 2 ? '8.5h' : 
                   index === 3 ? '6.2h' : '24h'}
                </p>
              </div>
              <div className="text-center">
                <p className="text-xs text-gray-500">SLA</p>
                <p className={`text-sm font-semibold ${
                  index === 0 ? 'text-green-600' : 
                  index === 1 ? 'text-blue-600' : 
                  index === 2 ? 'text-amber-600' :
                  index === 3 ? 'text-gray-600' : 'text-purple-600'
                }`}>
                  {index === 0 ? '95%' : 
                   index === 1 ? '92%' : 
                   index === 2 ? '85%' :
                   index === 3 ? '98%' : '100%'}
                </p>
              </div>
              <div className="text-center">
                <p className="text-xs text-gray-500">Trend</p>
                <div className={`flex items-center text-sm font-semibold ${
                  stat.trend.includes('+') ? 'text-green-600' : 'text-red-600'
                }`}>
                  <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M12 7a1 1 0 110-2h5a1 1 0 011 1v5a1 1 0 11-2 0V8.414l-4.293 4.293a1 1 0 01-1.414 0L8 10.414l-4.293 4.293a1 1 0 01-1.414-1.414l5-5a1 1 0 011.414 0L11 10.586 14.586 7H12z" clipRule="evenodd" />
                  </svg>
                  {stat.trend.split(' ')[0]}
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}