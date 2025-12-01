import { motion } from "framer-motion";
import { Clock, CheckCircle2 } from "lucide-react";

export default function TicketStats({ stats, loading }) {
  const statCards = [
    {
      title: "In Progress",
      value: stats.inProgress,
      iconBg: "bg-transparent",
      iconColor: "text-black",
      icon: <Clock className="w-6 h-6" />,
    },
    {
      title: "Pending",
      value: stats.pending,
      iconBg: "bg-transparent",
      iconColor: "text-black",
      icon: <Clock className="w-6 h-6" />,
    },
    {
      title: "Solved",
      value: stats.resolved,
      iconBg: "bg-transparent",
      iconColor: "text-black",
      icon: <CheckCircle2 className="w-6 h-6" />,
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
            <div className="relative bg-white rounded-2xl shadow-sm border border-black/10 overflow-hidden hover:shadow-xl transition-all duration-300">
              <div className="p-6">
                {/* Header */}
                <div className="flex items-center justify-between mb-6">
                  <div
                    className={`${stat.iconBg} p-3 rounded-xl ${stat.iconColor} border border-black group-hover:opacity-80 transition-opacity duration-300`}
                  >
                    {stat.icon}
                  </div>
                  <div className="text-right">
                    <p className="text-xs font-medium text-black uppercase tracking-wide">
                      {stat.title}
                    </p>
                  </div>
                </div>

                {/* Main Content */}
                <div className="space-y-4">
                  {/* Value */}
                  <div>
                    <h3 className="text-4xl font-bold text-black mb-1">
                      {loading ? (
                        <div className="h-10 bg-black/10 rounded-lg animate-pulse w-16"></div>
                      ) : (
                        stat.value ?? 0
                      )}
                    </h3>
                    <p className="text-sm text-black/60 font-medium">tickets</p>
                  </div>

                  {/* Percentage and Progress */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-semibold text-black/80">
                        {loading ? "..." : `${Math.round(percentage)}%`} of
                        total
                      </span>
                    </div>
                    {/* Progress Bar */}
                    <div className="w-full bg-black/10 rounded-full h-2.5 overflow-hidden">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{
                          width: loading ? "0%" : `${percentage}%`,
                        }}
                        transition={{ duration: 1, delay: 0.3 }}
                        className="h-full bg-black rounded-full"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        );
      })}
    </div>
  );
}
