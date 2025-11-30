import { motion } from "framer-motion";

export default function TicketStats({ stats, loading }) {
  const statCards = [
    {
      title: "In Progress",
      value: stats.inProgress,
      gradient: "from-amber-500 to-orange-500",
      bgGradient: "from-amber-50 to-orange-50",
      iconBg: "bg-gradient-to-br from-amber-400 to-orange-500",
      icon: (
        <svg
          className="w-6 h-6"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
          />
        </svg>
      ),
    },
    {
      title: "Pending",
      value: stats.pending,
      gradient: "from-violet-500 to-purple-600",
      bgGradient: "from-violet-50 to-purple-50",
      iconBg: "bg-gradient-to-br from-violet-400 to-purple-600",
      icon: (
        <svg
          className="w-6 h-6"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
          />
        </svg>
      ),
    },
    {
      title: "Solved",
      value: stats.resolved,
      gradient: "from-emerald-500 to-green-600",
      bgGradient: "from-emerald-50 to-green-50",
      iconBg: "bg-gradient-to-br from-emerald-400 to-green-600",
      icon: (
        <svg
          className="w-6 h-6"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
          />
        </svg>
      ),
    },
  ];

  const totalTickets =
    stats.total || statCards.reduce((sum, stat) => sum + stat.value, 0);

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
      {statCards.map((stat, index) => {
        const percentage =
          totalTickets > 0 ? (stat.value / totalTickets) * 100 : 0;

        return (
          <motion.div
            key={index}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: index * 0.1 }}
            whileHover={{ y: -4, scale: 1.02 }}
            className="relative group"
          >
            {/* Card */}
            <div className="relative bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden hover:shadow-xl transition-all duration-300">
              {/* Gradient accent bar */}
              <div
                className={`absolute top-0 left-0 right-0 h-1 bg-gradient-to-r ${stat.gradient}`}
              />

              <div className="p-6">
                {/* Header */}
                <div className="flex items-center justify-between mb-6">
                  <div
                    className={`${stat.iconBg} p-3 rounded-xl text-white shadow-lg group-hover:scale-110 transition-transform duration-300`}
                  >
                    {stat.icon}
                  </div>
                  <div className="text-right">
                    <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">
                      {stat.title}
                    </p>
                  </div>
                </div>

                {/* Main Content */}
                <div className="space-y-4">
                  {/* Value */}
                  <div>
                    <h3 className="text-4xl font-bold text-gray-900 mb-1">
                      {loading ? (
                        <div className="h-10 bg-gray-200 rounded-lg animate-pulse w-16"></div>
                      ) : (
                        stat.value ?? 0
                      )}
                    </h3>
                    <p className="text-sm text-gray-500 font-medium">tickets</p>
                  </div>

                  {/* Percentage and Progress */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-semibold text-gray-700">
                        {loading ? "..." : `${Math.round(percentage)}%`} of
                        total
                      </span>
                    </div>
                    {/* Progress Bar */}
                    <div className="w-full bg-gray-100 rounded-full h-2.5 overflow-hidden">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{
                          width: loading ? "0%" : `${percentage}%`,
                        }}
                        transition={{ duration: 1, delay: 0.3 }}
                        className={`h-full bg-gradient-to-r ${stat.gradient} rounded-full shadow-sm`}
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Decorative background gradient */}
              <div
                className={`absolute bottom-0 left-0 right-0 h-32 bg-gradient-to-t ${stat.bgGradient} opacity-30 -z-0 pointer-events-none`}
              />
            </div>
          </motion.div>
        );
      })}
    </div>
  );
}
