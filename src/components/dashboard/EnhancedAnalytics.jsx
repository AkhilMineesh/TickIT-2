"use client";

import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  Target,
  TrendingUp,
  TrendingDown,
  Clock,
  Award,
  Activity,
  AlertCircle,
  CheckCircle2,
  XCircle,
  BarChart3,
  PieChart,
  Zap,
  Info,
  Calendar,
  Timer,
  Users,
  FileText,
  ArrowUpRight,
  ArrowDownRight,
  Sparkles,
} from "lucide-react";
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  CartesianGrid,
  XAxis,
  YAxis,
  Legend,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  Cell,
  PieChart as RechartsPieChart,
  Pie,
  Label,
} from "recharts";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

const COLORS = {
  primary: "hsl(217, 91%, 60%)",
  success: "hsl(142, 71%, 45%)",
  warning: "hsl(38, 92%, 50%)",
  danger: "hsl(0, 84%, 60%)",
  info: "hsl(199, 89%, 48%)",
};

export default function EnhancedAnalytics({ tickets, stats, timeRange }) {
  const [hoveredMetric, setHoveredMetric] = useState(null);

  // Calculate comprehensive metrics
  const metrics = useMemo(() => {
    if (!tickets || tickets.length === 0) {
      return {
        resolutionRate: 0,
        avgResolutionTime: 0,
        thisMonthResolved: 0,
        totalActive: 0,
        avgResponseTime: 0,
        slaCompliance: 0,
        categoryInsights: [],
        trendData: [],
        priorityBreakdown: [],
      };
    }

    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const thirtyDaysAgo = new Date(now);
    thirtyDaysAgo.setDate(now.getDate() - 30);

    // Filter tickets by time range
    const filteredTickets = tickets.filter((t) => {
      const created = new Date(t.created_at);
      if (timeRange === "24h") {
        const hoursAgo = new Date(now);
        hoursAgo.setHours(now.getHours() - 24);
        return created >= hoursAgo;
      } else if (timeRange === "7days") {
        const daysAgo = new Date(now);
        daysAgo.setDate(now.getDate() - 7);
        return created >= daysAgo;
      } else if (timeRange === "30days") {
        return created >= thirtyDaysAgo;
      }
      return true;
    });

    const solvedTickets = filteredTickets.filter(
      (t) =>
        (t.status_label || t.status || "").toLowerCase().includes("solved") ||
        (t.status_label || t.status || "").toLowerCase().includes("closed")
    );

    const totalTickets = filteredTickets.length;
    const resolutionRate =
      totalTickets > 0 ? (solvedTickets.length / totalTickets) * 100 : 0;

    // Calculate average resolution time
    let totalResolutionTime = 0;
    let resolvedCount = 0;
    solvedTickets.forEach((ticket) => {
      const created = new Date(ticket.created_at);
      const resolved = ticket.resolved_at
        ? new Date(ticket.resolved_at)
        : ticket.updated_at
          ? new Date(ticket.updated_at)
          : new Date(created.getTime() + 2 * 24 * 60 * 60 * 1000);
      const hours = (resolved.getTime() - created.getTime()) / (1000 * 60 * 60);
      if (hours > 0 && hours < 720) {
        // Reasonable range: 0-30 days
        totalResolutionTime += hours;
        resolvedCount++;
      }
    });
    const avgResolutionTime =
      resolvedCount > 0 ? totalResolutionTime / resolvedCount : 0;

    // This month resolved
    const thisMonthResolved = solvedTickets.filter((t) => {
      const resolved = t.resolved_at
        ? new Date(t.resolved_at)
        : t.updated_at
          ? new Date(t.updated_at)
          : new Date(t.created_at);
      return resolved >= startOfMonth;
    }).length;

    // Average response time (time to first assignment/update)
    let totalResponseTime = 0;
    let responseCount = 0;
    filteredTickets.forEach((ticket) => {
      const created = new Date(ticket.created_at);
      const firstUpdate = ticket.updated_at
        ? new Date(ticket.updated_at)
        : null;
      if (firstUpdate) {
        const hours = (firstUpdate.getTime() - created.getTime()) / (1000 * 60 * 60);
        if (hours > 0 && hours < 168) {
          // 0-7 days
          totalResponseTime += hours;
          responseCount++;
        }
      }
    });
    const avgResponseTime =
      responseCount > 0 ? totalResponseTime / responseCount : 0;

    // SLA Compliance (assuming 24h response time SLA)
    const slaCompliant = filteredTickets.filter((ticket) => {
      const created = new Date(ticket.created_at);
      const firstUpdate = ticket.updated_at
        ? new Date(ticket.updated_at)
        : ticket._users_id_assign
          ? new Date(created.getTime() + 1 * 60 * 60 * 1000) // Assume assigned within 1h
          : null;
      if (!firstUpdate) return false;
      const hours = (firstUpdate.getTime() - created.getTime()) / (1000 * 60 * 60);
      return hours <= 24;
    }).length;
    const slaCompliance =
      filteredTickets.length > 0
        ? (slaCompliant / filteredTickets.length) * 100
        : 0;

    // Category insights
    const categoryCounts = {};
    filteredTickets.forEach((ticket) => {
      const category =
        ticket.itilcategory_label ||
        ticket.category ||
        ticket.itilcategory ||
        "Uncategorized";
      categoryCounts[category] = (categoryCounts[category] || 0) + 1;
    });
    const categoryInsights = Object.entries(categoryCounts)
      .map(([name, count]) => ({
        name: name.length > 20 ? name.substring(0, 20) + "..." : name,
        value: count,
        percentage: totalTickets > 0 ? (count / totalTickets) * 100 : 0,
      }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 5);

    // Trend data (last 7 days)
    const trendData = [];
    for (let i = 6; i >= 0; i--) {
      const date = new Date(now);
      date.setDate(now.getDate() - i);
      date.setHours(0, 0, 0, 0);

      const dayTickets = filteredTickets.filter((t) => {
        const created = new Date(t.created_at);
        return created.toDateString() === date.toDateString();
      });

      const dayResolved = solvedTickets.filter((t) => {
        const resolved = t.resolved_at
          ? new Date(t.resolved_at)
          : t.updated_at
            ? new Date(t.updated_at)
            : new Date(t.created_at);
        return resolved.toDateString() === date.toDateString();
      });

      trendData.push({
        date: date.toLocaleDateString("en-US", { month: "short", day: "numeric" }),
        Created: dayTickets.length,
        Resolved: dayResolved.length,
      });
    }

    // Priority breakdown
    const priorityCounts = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    const priorityLabels = {
      1: "Very Low",
      2: "Low",
      3: "Medium",
      4: "High",
      5: "Very High",
    };
    filteredTickets.forEach((ticket) => {
      const priority = ticket.priority_id || ticket.priority || 3;
      if (priority >= 1 && priority <= 5) {
        priorityCounts[priority]++;
      }
    });
    const priorityBreakdown = Object.entries(priorityCounts)
      .filter(([_, count]) => count > 0)
      .map(([priority, count]) => ({
        name: priorityLabels[priority] || `Priority ${priority}`,
        value: count,
        priority: parseInt(priority),
      }))
      .sort((a, b) => b.priority - a.priority);

    return {
      resolutionRate: Math.round(resolutionRate * 10) / 10,
      avgResolutionTime: Math.round(avgResolutionTime * 10) / 10,
      thisMonthResolved,
      totalActive: totalTickets - solvedTickets.length,
      avgResponseTime: Math.round(avgResponseTime * 10) / 10,
      slaCompliance: Math.round(slaCompliance * 10) / 10,
      categoryInsights,
      trendData,
      priorityBreakdown,
      totalTickets,
      solvedTickets: solvedTickets.length,
    };
  }, [tickets, timeRange]);

  // Calculate trend indicators
  const trendIndicators = useMemo(() => {
    if (metrics.trendData.length < 2) {
      return { created: 0, resolved: 0 };
    }
    const firstCreated = metrics.trendData[0].Created;
    const lastCreated =
      metrics.trendData[metrics.trendData.length - 1].Created;
    const firstResolved = metrics.trendData[0].Resolved;
    const lastResolved =
      metrics.trendData[metrics.trendData.length - 1].Resolved;

    const createdTrend =
      firstCreated > 0
        ? ((lastCreated - firstCreated) / firstCreated) * 100
        : 0;
    const resolvedTrend =
      firstResolved > 0
        ? ((lastResolved - firstResolved) / firstResolved) * 100
        : 0;

    return {
      created: Math.round(createdTrend * 10) / 10,
      resolved: Math.round(resolvedTrend * 10) / 10,
    };
  }, [metrics.trendData]);

  const MetricCard = ({
    title,
    value,
    subtitle,
    icon: Icon,
    iconColor,
    iconBg,
    trend,
    tooltip,
  }) => (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            whileHover={{ y: -4, scale: 1.02 }}
            className="relative group cursor-pointer"
          >
            <div className="rounded-2xl border border-border/50 bg-card/50 backdrop-blur-sm shadow-lg hover:shadow-xl transition-all duration-300 overflow-hidden">
              <div className="p-6">
                <div className="flex items-start justify-between mb-4">
                  <div className={`p-3 rounded-xl ${iconBg}`}>
                    <Icon className={`w-5 h-5 ${iconColor}`} />
                  </div>
                  {trend !== undefined && (
                    <div
                      className={`flex items-center gap-1 text-sm font-semibold ${
                        trend >= 0 ? "text-green-600" : "text-red-600"
                      }`}
                    >
                      {trend >= 0 ? (
                        <ArrowUpRight className="w-4 h-4" />
                      ) : (
                        <ArrowDownRight className="w-4 h-4" />
                      )}
                      {Math.abs(trend)}%
                    </div>
                  )}
                </div>
                <div>
                  <p className="text-sm font-medium text-muted-foreground mb-1">
                    {title}
                  </p>
                  <p className="text-3xl font-bold text-foreground mb-1">
                    {typeof value === "number"
                      ? value.toLocaleString()
                      : value}
                  </p>
                  {subtitle && (
                    <p className="text-xs text-muted-foreground">{subtitle}</p>
                  )}
                </div>
              </div>
            </div>
            {tooltip && (
              <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
                <Info className="w-4 h-4 text-muted-foreground" />
              </div>
            )}
          </motion.div>
        </TooltipTrigger>
        {tooltip && (
          <TooltipContent side="top" className="max-w-xs">
            <p className="text-sm">{tooltip}</p>
          </TooltipContent>
        )}
      </Tooltip>
    </TooltipProvider>
  );

  return (
    <div className="w-full space-y-6">
      {/* Enhanced KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard
          title="Resolution Rate"
          value={`${metrics.resolutionRate}%`}
          subtitle={`${metrics.solvedTickets} of ${metrics.totalTickets} tickets`}
          icon={Target}
          iconColor="text-blue-600"
          iconBg="bg-blue-100 dark:bg-blue-900/20"
          trend={trendIndicators.resolved}
          tooltip="Percentage of tickets successfully resolved. Higher is better."
        />
        <MetricCard
          title="Avg Resolution Time"
          value={`${metrics.avgResolutionTime}h`}
          subtitle={
            metrics.avgResolutionTime < 24
              ? "Excellent performance"
              : metrics.avgResolutionTime < 48
                ? "Good performance"
                : "Needs improvement"
          }
          icon={Clock}
          iconColor="text-green-600"
          iconBg="bg-green-100 dark:bg-green-900/20"
          tooltip="Average time from ticket creation to resolution in hours."
        />
        <MetricCard
          title="SLA Compliance"
          value={`${metrics.slaCompliance}%`}
          subtitle={
            metrics.slaCompliance >= 90
              ? "Meeting targets"
              : metrics.slaCompliance >= 75
                ? "Near target"
                : "Below target"
          }
          icon={Award}
          iconColor="text-purple-600"
          iconBg="bg-purple-100 dark:bg-purple-900/20"
          tooltip="Percentage of tickets meeting 24-hour response time SLA."
        />
        <MetricCard
          title="Active Tickets"
          value={metrics.totalActive}
          subtitle={`${metrics.thisMonthResolved} resolved this month`}
          icon={Activity}
          iconColor="text-orange-600"
          iconBg="bg-orange-100 dark:bg-orange-900/20"
          trend={trendIndicators.created}
          tooltip="Currently open tickets requiring attention."
        />
      </div>

      {/* Main Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Trend Chart */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-2xl border border-border/50 bg-card/50 backdrop-blur-sm shadow-lg overflow-hidden"
        >
          <div className="p-6">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h3 className="text-lg font-semibold text-foreground mb-1">
                  Ticket Trends
                </h3>
                <p className="text-sm text-muted-foreground">
                  Created vs resolved (7 days)
                </p>
              </div>
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Info className="w-4 h-4 text-muted-foreground cursor-help" />
                  </TooltipTrigger>
                  <TooltipContent>
                    <p className="text-sm">
                      Daily comparison of new tickets created and tickets
                      resolved
                    </p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            </div>
            {metrics.trendData.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={metrics.trendData} margin={{ top: 5, right: 30, left: 20, bottom: 30 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                  <XAxis
                    dataKey="date"
                    stroke="#6b7280"
                    tick={{ fill: "#6b7280", fontSize: 12 }}
                  >
                    <Label
                      value="Date"
                      position="insideBottom"
                      offset={-5}
                      style={{ textAnchor: "middle", fill: "#6b7280", fontSize: 12, fontWeight: 500 }}
                    />
                  </XAxis>
                  <YAxis
                    stroke="#6b7280"
                    tick={{ fill: "#6b7280", fontSize: 12 }}
                  >
                    <Label
                      value="Number of Tickets"
                      angle={-90}
                      position="insideLeft"
                      style={{ textAnchor: "middle", fill: "#6b7280", fontSize: 12, fontWeight: 500 }}
                    />
                  </YAxis>
                  <RechartsTooltip
                    contentStyle={{
                      backgroundColor: "white",
                      border: "1px solid #e5e7eb",
                      borderRadius: "8px",
                    }}
                  />
                  <Legend />
                  <Line
                    type="monotone"
                    dataKey="Created"
                    stroke={COLORS.primary}
                    strokeWidth={2}
                    dot={{ fill: COLORS.primary, r: 4 }}
                    activeDot={{ r: 6 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="Resolved"
                    stroke={COLORS.success}
                    strokeWidth={2}
                    dot={{ fill: COLORS.success, r: 4 }}
                    activeDot={{ r: 6 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-[300px] flex items-center justify-center text-muted-foreground">
                No data available
              </div>
            )}
          </div>
        </motion.div>

        {/* Priority Distribution */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="rounded-2xl border border-border/50 bg-card/50 backdrop-blur-sm shadow-lg overflow-hidden"
        >
          <div className="p-6">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h3 className="text-lg font-semibold text-foreground mb-1">
                  Priority Distribution
                </h3>
                <p className="text-sm text-muted-foreground">
                  Tickets by priority level
                </p>
              </div>
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Info className="w-4 h-4 text-muted-foreground cursor-help" />
                  </TooltipTrigger>
                  <TooltipContent>
                    <p className="text-sm">
                      Breakdown of tickets by priority. Higher priority tickets
                      require faster resolution.
                    </p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            </div>
            {metrics.priorityBreakdown.length > 0 ? (
              <div className="space-y-4">
                <ResponsiveContainer width="100%" height={200}>
                  <RechartsPieChart>
                    <Pie
                      data={metrics.priorityBreakdown}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={({ name, percent }) =>
                        `${name}: ${(percent * 100).toFixed(0)}%`
                      }
                      outerRadius={80}
                      fill="#8884d8"
                      dataKey="value"
                    >
                      {metrics.priorityBreakdown.map((entry, index) => (
                        <Cell
                          key={`cell-${index}`}
                          fill={
                            [
                              "#22c55e",
                              "#84cc16",
                              "#eab308",
                              "#f97316",
                              "#ef4444",
                            ][entry.priority - 1] || "#94a3b8"
                          }
                        />
                      ))}
                    </Pie>
                    <RechartsTooltip />
                  </RechartsPieChart>
                </ResponsiveContainer>
                <div className="space-y-2">
                  {metrics.priorityBreakdown.map((item) => (
                    <div
                      key={item.name}
                      className="flex items-center justify-between text-sm"
                    >
                      <span className="text-muted-foreground">{item.name}</span>
                      <span className="font-semibold text-foreground">
                        {item.value}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="h-[200px] flex items-center justify-center text-muted-foreground">
                No data available
              </div>
            )}
          </div>
        </motion.div>

        {/* Category Insights */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="rounded-2xl border border-border/50 bg-card/50 backdrop-blur-sm shadow-lg overflow-hidden"
        >
          <div className="p-6">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h3 className="text-lg font-semibold text-foreground mb-1">
                  Top Categories
                </h3>
                <p className="text-sm text-muted-foreground">
                  Most common issue types
                </p>
              </div>
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Info className="w-4 h-4 text-muted-foreground cursor-help" />
                  </TooltipTrigger>
                  <TooltipContent>
                    <p className="text-sm">
                      Categories with the highest ticket volume. Helps identify
                      common issues.
                    </p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            </div>
            {metrics.categoryInsights.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <BarChart
                  data={metrics.categoryInsights}
                  layout="vertical"
                  margin={{ top: 5, right: 30, left: 20, bottom: 30 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                  <XAxis type="number" stroke="#6b7280">
                    <Label
                      value="Number of Tickets"
                      position="insideBottom"
                      offset={-5}
                      style={{ textAnchor: "middle", fill: "#6b7280", fontSize: 12, fontWeight: 500 }}
                    />
                  </XAxis>
                  <YAxis
                    dataKey="name"
                    type="category"
                    stroke="#6b7280"
                    tick={{ fill: "#6b7280", fontSize: 12 }}
                    width={120}
                  >
                    <Label
                      value="Category"
                      angle={-90}
                      position="insideLeft"
                      style={{ textAnchor: "middle", fill: "#6b7280", fontSize: 12, fontWeight: 500 }}
                    />
                  </YAxis>
                  <RechartsTooltip
                    contentStyle={{
                      backgroundColor: "white",
                      border: "1px solid #e5e7eb",
                      borderRadius: "8px",
                    }}
                    formatter={(value, name) => [
                      `${value} tickets (${metrics.categoryInsights.find((c) => c.value === value)?.percentage.toFixed(1)}%)`,
                      "Count",
                    ]}
                  />
                  <Bar dataKey="value" fill={COLORS.primary} radius={[0, 8, 8, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-[300px] flex items-center justify-center text-muted-foreground">
                No data available
              </div>
            )}
          </div>
        </motion.div>

        {/* Performance Summary */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="rounded-2xl border border-border/50 bg-card/50 backdrop-blur-sm shadow-lg overflow-hidden"
        >
          <div className="p-6">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h3 className="text-lg font-semibold text-foreground mb-1">
                  Performance Summary
                </h3>
                <p className="text-sm text-muted-foreground">
                  Key metrics at a glance
                </p>
              </div>
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Info className="w-4 h-4 text-muted-foreground cursor-help" />
                  </TooltipTrigger>
                  <TooltipContent>
                    <p className="text-sm">
                      Overview of your ticket handling performance metrics
                    </p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            </div>
            <div className="space-y-4">
              <div className="flex items-center justify-between p-4 bg-muted/50 rounded-lg">
                <div className="flex items-center gap-3">
                  <Timer className="w-5 h-5 text-blue-600" />
                  <div>
                    <p className="text-sm font-medium text-foreground">
                      Avg Response Time
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Time to first action
                    </p>
                  </div>
                </div>
                <p className="text-lg font-bold text-foreground">
                  {metrics.avgResponseTime.toFixed(1)}h
                </p>
              </div>
              <div className="flex items-center justify-between p-4 bg-muted/50 rounded-lg">
                <div className="flex items-center gap-3">
                  <CheckCircle2 className="w-5 h-5 text-green-600" />
                  <div>
                    <p className="text-sm font-medium text-foreground">
                      Resolved This Month
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Current month total
                    </p>
                  </div>
                </div>
                <p className="text-lg font-bold text-foreground">
                  {metrics.thisMonthResolved}
                </p>
              </div>
              <div className="flex items-center justify-between p-4 bg-muted/50 rounded-lg">
                <div className="flex items-center gap-3">
                  <FileText className="w-5 h-5 text-purple-600" />
                  <div>
                    <p className="text-sm font-medium text-foreground">
                      Total Tickets
                    </p>
                    <p className="text-xs text-muted-foreground">
                      In selected period
                    </p>
                  </div>
                </div>
                <p className="text-lg font-bold text-foreground">
                  {metrics.totalTickets}
                </p>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}

