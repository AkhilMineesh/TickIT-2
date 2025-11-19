export default function TicketStats({ stats, loading }) {
  const statCards = [
    {
      title: 'New',
      value: stats.open,
      color: 'bg-green-500',
      textColor: 'text-blue-600',
      borderColor: 'border-blue-200',
      bgColor: 'bg-blue-50',
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
        </svg>
      ),
      trend: '+2 this week'
    },
    {
      title: 'In Progress',
      value: stats.inProgress,
      color: 'bg-blue-500',
      textColor: 'text-amber-600',
      borderColor: 'border-amber-200',
      bgColor: 'bg-amber-50',
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      ),
      
      trend: '+5 this week'
    },
    {
      title: 'Pending',
      value: stats.pending,
      color: 'bg-amber-500',
      textColor: 'text-violet-600',
      borderColor: 'border-violet-200',
      bgColor: 'bg-violet-50',
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      ),
      
      trend: '+1 this week'
    },
    {
      title: 'Solved',
      value: stats.resolved,
      color: 'bg-gray-500',
      textColor: 'text-green-600',
      borderColor: 'border-green-200',
      bgColor: 'bg-green-50',
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      ),
      
      trend: '+12 this week'
    },
    {
      title: 'Closed',
      value: stats.closed,
      color: 'bg-purple-500',
      textColor: 'text-gray-600',
      borderColor: 'border-gray-200',
      bgColor: 'bg-gray-50',
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
        </svg>
      ),
      
      trend: '+8 this week'
    }
  ];

  const totalTickets = stats.total || statCards.reduce((sum, stat) => sum + stat.value, 0);

  return (
    <div className="pt-3 flex flex-row gap-3 sm:gap-4 md:gap-6 mb-8 overflow-x-auto pb-2 -mx-2 sm:-mx-4 px-2 sm:px-4 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
      {statCards.map((stat, index) => {
        const percentage = totalTickets > 0 ? (stat.value / totalTickets) * 100 : 0;
        
        return (
          <div
            key={index}
            className={`bg-white/80 backdrop-blur-xl rounded-xl sm:rounded-2xl border ${stat.borderColor} p-3 sm:p-4 md:p-6 hover:shadow-lg transition-all duration-300 hover:translate-y-[-2px] group flex-1 min-w-[140px] sm:min-w-[160px] md:min-w-0 flex-shrink-0 sm:flex-shrink`}
          >
            {/* Header with Icon and Title */}
            <div className="flex items-center justify-center gap-1 mb-3 sm:mb-4 transition-all duration-300">
              <div className="flex flex-row items-center gap-1 sm:gap-2 transition-all duration-300">
                <div className={`flex flex-row items-center text-xs sm:text-sm font-semibold p-1.5 sm:p-2 gap-1.5 sm:gap-2 md:gap-3 rounded-lg sm:rounded-xl ${stat.bgColor} ${stat.textColor} group-hover:scale-110 transition-all duration-300`}>
                  <div className="w-3 h-3 sm:w-4 sm:h-4 md:w-5 md:h-5 flex-shrink-0 flex items-center justify-center">
                    {stat.icon}
                  </div>
                  <span className="whitespace-nowrap">{stat.title}</span>
                </div>
              </div>
              
              {/* Trend Indicator */}
              {/* <div className={`text-xs text-center px-2 py-1 rounded-full ${stat.bgColor} ${stat.textColor} font-medium`}>
                {stat.trend}
              </div> */}
            </div>

            {/* Main Value */}
            <div className="flex flex-col items-center sm:items-end justify-between mb-3 sm:mb-4 md:flex-row gap-2">
              <div className="text-center sm:text-left">
                <h3 className="text-2xl sm:text-3xl font-bold text-gray-900">
                  {loading ? (
                    <div className="h-6 sm:h-8 bg-gray-200 rounded animate-pulse w-10 sm:w-12"></div>
                  ) : (
                    stat.value != null ? stat.value : 0
                  )}
                </h3>
                <p className="text-xs text-gray-500">tickets</p>
              </div>
              
              {/* Percentage */}
              <div className="text-center sm:text-right">
                <p className="text-2xl sm:text-3xl font-bold text-black">
                  {loading ? '...' : `${Math.round(percentage)}%`}
                </p>
                <p className="text-xs text-gray-500">of total</p>
              </div>
            </div>

            {/* Progress Bar */}
            {/* <div className="mt-4">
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
            </div> */}

            {/* Additional Metrics */}
            {/* <div className="hidden md:flex flex justify-between items-center mt-4 pt-4 border-t border-gray-100 ">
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
                  index === 0 ? 'text-blue-600' : 
                  index === 1 ? 'text-amber-600' : 
                  index === 2 ? 'text-violet-600' :
                  index === 3 ? 'text-green-600' : 'text-gray-600'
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
            </div> */}
          </div>
        );
      })}
    </div>
  );
}