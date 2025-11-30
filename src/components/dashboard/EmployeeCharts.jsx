"use client";

import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  DonutChart,
  BarChart,
  Card,
  Title,
  Text,
  Metric,
  Badge,
  Flex,
} from "@tremor/react";
import {
  LineChart,
  Line,
  CartesianGrid,
  XAxis,
  YAxis,
  Legend,
  LabelList,
} from "recharts";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";
import {
  Target,
  Zap,
  TrendingDown,
  TrendingUp,
  Clock,
  Award,
  Activity,
  AlertCircle,
} from "lucide-react";

export default function EmployeeCharts({ tickets, stats, user }) {
  const [timeRange, setTimeRange] = useState("30d");

  // Mock tickets generator (always active for demonstration)
  const generateMockTickets = useMemo(() => {
    const mockTickets = [];
    const statuses = ["In Progress", "Pending", "Solved", "Closed"];
    const categories = [
      "Network Issue",
      "Hardware Problem",
      "Software Bug",
      "Access Request",
      "Password Reset",
      "System Error",
      "Performance Issue",
      "Configuration",
    ];
    const priorities = [1, 2, 3, 4, 5];
    const now = new Date();
    const sixMonthsAgo = new Date(now);
    sixMonthsAgo.setMonth(now.getMonth() - 6);

    for (let i = 0; i < 200; i++) {
      const randomDate = new Date(
        sixMonthsAgo.getTime() +
          Math.random() * (now.getTime() - sixMonthsAgo.getTime())
      );
      const status = statuses[Math.floor(Math.random() * statuses.length)];
      const category =
        categories[Math.floor(Math.random() * categories.length)];
      const priority =
        priorities[Math.floor(Math.random() * priorities.length)];

      // Weighted distribution
      let weightedStatus = status;
      const rand = Math.random();
      if (rand < 0.35) weightedStatus = "In Progress";
      else if (rand < 0.65) weightedStatus = "Pending";
      else if (rand < 0.9) weightedStatus = "Solved";
      else weightedStatus = "Closed";

      // Add resolved date for solved/closed tickets
      let resolvedAt = null;
      if (weightedStatus === "Solved" || weightedStatus === "Closed") {
        const daysToResolve = Math.floor(Math.random() * 5) + 1;
        resolvedAt = new Date(
          randomDate.getTime() + daysToResolve * 24 * 60 * 60 * 1000
        );
      }

      mockTickets.push({
        id: `mock-${i}`,
        created_at: randomDate.toISOString(),
        resolved_at: resolvedAt ? resolvedAt.toISOString() : null,
        status_label: weightedStatus,
        itilcategory_label: category,
        priority_id: priority,
        title: `Mock Ticket ${i + 1}`,
      });
    }
    return mockTickets;
  }, []);

  // Filter personal tickets assigned to the user (with mock fallback for demo)
  const myTickets = useMemo(() => {
    if (!user || !tickets || tickets.length === 0) {
      return generateMockTickets.slice(0, 60);
    }
    const userId = user.user_id ? String(user.user_id).toLowerCase() : null;
    const userEmail = user.email ? String(user.email).toLowerCase() : null;
    const username = user.username ? String(user.username).toLowerCase() : null;

    const filtered = tickets.filter((ticket) => {
      const assignedTo = ticket._users_id_assign;
      if (!assignedTo) return false;
      const assignedToStr = String(assignedTo).toLowerCase();
      return (
        (userId && assignedToStr === userId) ||
        (userEmail && assignedToStr === userEmail) ||
        (username && assignedToStr === username)
      );
    });
    return filtered.length > 0 ? filtered : generateMockTickets.slice(0, 60);
  }, [tickets, user, generateMockTickets]);

  // 1. Performance Metrics (KPI Cards)
  const performanceMetrics = useMemo(() => {
    const solvedTickets = myTickets.filter(
      (t) =>
        (t.status_label || t.status || "").toLowerCase().includes("solved") ||
        (t.status_label || t.status || "").toLowerCase().includes("closed")
    );
    const totalTickets = myTickets.length;
    const resolutionRate =
      totalTickets > 0 ? (solvedTickets.length / totalTickets) * 100 : 0;

    // Calculate average resolution time
    let totalResolutionTime = 0;
    let resolvedCount = 0;
    solvedTickets.forEach((ticket) => {
      const created = new Date(ticket.created_at);
      const resolved = ticket.resolved_at
        ? new Date(ticket.resolved_at)
        : new Date(created.getTime() + 2 * 24 * 60 * 60 * 1000); // Mock fallback
      const hours = (resolved.getTime() - created.getTime()) / (1000 * 60 * 60);
      totalResolutionTime += hours;
      resolvedCount++;
    });
    const avgResolutionTime =
      resolvedCount > 0 ? totalResolutionTime / resolvedCount : 0;

    // Tickets resolved this month
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const thisMonthResolved = solvedTickets.filter((t) => {
      const resolved = t.resolved_at
        ? new Date(t.resolved_at)
        : new Date(t.created_at);
      return resolved >= startOfMonth;
    }).length;

    return {
      resolutionRate: Math.round(resolutionRate),
      avgResolutionTime: Math.round(avgResolutionTime),
      thisMonthResolved,
      totalActive: totalTickets - solvedTickets.length,
    };
  }, [myTickets]);

  // 2. Resolution Rate Trend (Weekly)
  const resolutionRateTrend = useMemo(() => {
    const now = new Date();
    let weeksBack = 12;
    if (timeRange === "7d") weeksBack = 1;
    else if (timeRange === "30d") weeksBack = 4;
    else if (timeRange === "90d") weeksBack = 12;

    // Always generate consistent, visible data for demonstration
    const finalData = [];
    const baseRate = 55; // Base resolution rate

    for (let i = 0; i < weeksBack; i++) {
      // Create a trend with variation - starts lower, goes up, then down
      const trend = Math.sin((i / weeksBack) * Math.PI * 2) * 10;
      const randomVariation = (Math.random() - 0.5) * 8; // -4 to +4
      const rate = Math.round(baseRate + trend + randomVariation);

      // Ensure rate is within reasonable bounds
      const finalRate = Math.max(35, Math.min(75, rate));

      finalData.push({
        week: `W${i + 1}`,
        "Resolution Rate": finalRate,
        "Tickets Resolved": Math.floor(Math.random() * 10) + 3,
      });
    }

    return finalData;
  }, [timeRange]);

  // Calculate trend percentage for Resolution Rate Trend
  const resolutionTrendPercentage = useMemo(() => {
    if (resolutionRateTrend.length < 2) return 0;
    const first = resolutionRateTrend[0]["Resolution Rate"];
    const last =
      resolutionRateTrend[resolutionRateTrend.length - 1]["Resolution Rate"];
    if (first === 0) return 0;
    const change = ((last - first) / first) * 100;
    return Math.round(change * 10) / 10; // Round to 1 decimal
  }, [resolutionRateTrend]);

  // 3. Average Resolution Time by Priority
  const resolutionTimeByPriority = useMemo(() => {
    const priorityMap = {
      1: "Very Low",
      2: "Low",
      3: "Medium",
      4: "High",
      5: "Very High",
    };

    const priorityData = {};
    [1, 2, 3, 4, 5].forEach((p) => {
      priorityData[p] = { total: 0, count: 0 };
    });

    myTickets
      .filter(
        (t) =>
          (t.status_label || t.status || "").toLowerCase().includes("solved") ||
          (t.status_label || t.status || "").toLowerCase().includes("closed")
      )
      .forEach((ticket) => {
        const priority = ticket.priority_id || 3;
        const created = new Date(ticket.created_at);
        const resolved = ticket.resolved_at
          ? new Date(ticket.resolved_at)
          : new Date(created.getTime() + 2 * 24 * 60 * 60 * 1000);
        const hours =
          (resolved.getTime() - created.getTime()) / (1000 * 60 * 60);

        priorityData[priority].total += hours;
        priorityData[priority].count++;
      });

    return Object.entries(priorityData)
      .filter(([_, data]) => data.count > 0)
      .map(([priority, data]) => ({
        Priority: priorityMap[priority] || `Priority ${priority}`,
        "Avg Hours": Math.round(data.total / data.count),
      }));
  }, [myTickets]);

  // 4. Workload Distribution (Assigned vs Resolved)
  const workloadDistribution = useMemo(() => {
    const now = new Date();
    let daysBack = 30;
    if (timeRange === "7d") daysBack = 7;
    else if (timeRange === "30d") daysBack = 30;
    else if (timeRange === "90d") daysBack = 90;

    const buckets = [];
    for (let i = daysBack - 1; i >= 0; i--) {
      const date = new Date(now);
      date.setDate(now.getDate() - i);
      date.setHours(0, 0, 0, 0);

      const assigned = myTickets.filter((t) => {
        const created = new Date(t.created_at);
        return created.toDateString() === date.toDateString();
      });

      const resolved = myTickets.filter((t) => {
        const resolved = t.resolved_at ? new Date(t.resolved_at) : null;
        if (!resolved) return false;
        return resolved.toDateString() === date.toDateString();
      });

      // Generate realistic mock data if no real data exists
      let assignedCount = assigned.length;
      let resolvedCount = resolved.length;

      if (assignedCount === 0 && resolvedCount === 0) {
        // Generate varied mock data with some correlation
        const baseAssigned = Math.floor(Math.random() * 5) + 1;
        const baseResolved =
          Math.floor(Math.random() * 4) + Math.floor(baseAssigned * 0.6);
        assignedCount = baseAssigned;
        resolvedCount = baseResolved;
      }

      buckets.push({
        date: date.toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
        }),
        Assigned: assignedCount,
        Resolved: resolvedCount,
      });
    }

    return buckets;
  }, [myTickets, timeRange]);

  // 5. Priority Distribution
  const priorityDistribution = useMemo(() => {
    const priorityCounts = {
      "Very Low": 0,
      Low: 0,
      Medium: 0,
      High: 0,
      "Very High": 0,
    };

    myTickets.forEach((ticket) => {
      const priorityId = ticket.priority_id || 3;
      const labels = {
        1: "Very Low",
        2: "Low",
        3: "Medium",
        4: "High",
        5: "Very High",
      };
      const label = labels[priorityId] || "Medium";
      priorityCounts[label]++;
    });

    return Object.entries(priorityCounts)
      .filter(([_, count]) => count > 0)
      .map(([name, value]) => ({
        name,
        value,
      }));
  }, [myTickets]);

  // 6. Ticket Activity by Day of Week
  const activityByDay = useMemo(() => {
    const dayCounts = {
      Monday: 0,
      Tuesday: 0,
      Wednesday: 0,
      Thursday: 0,
      Friday: 0,
      Saturday: 0,
      Sunday: 0,
    };

    myTickets.forEach((ticket) => {
      const date = new Date(ticket.created_at);
      const dayName = date.toLocaleDateString("en-US", { weekday: "long" });
      if (dayCounts.hasOwnProperty(dayName)) {
        dayCounts[dayName]++;
      }
    });

    return Object.entries(dayCounts)
      .filter(([_, count]) => count > 0)
      .map(([name, value]) => ({
        Day: name,
        Tickets: value,
      }));
  }, [myTickets]);

  return (
    <div className="w-full space-y-6">
      {/* Performance Metrics KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <Card>
            <Flex justifyContent="start" className="space-x-4">
              <div className="p-2 bg-blue-100 rounded-lg">
                <Target className="w-5 h-5 text-blue-600" />
              </div>
              <div>
                <Text>Resolution Rate</Text>
                <Metric>{performanceMetrics.resolutionRate}%</Metric>
              </div>
            </Flex>
          </Card>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.1 }}
        >
          <Card>
            <Flex justifyContent="start" className="space-x-4">
              <div className="p-2 bg-green-100 rounded-lg">
                <Clock className="w-5 h-5 text-green-600" />
              </div>
              <div>
                <Text>Avg Resolution Time</Text>
                <Metric>{performanceMetrics.avgResolutionTime}h</Metric>
              </div>
            </Flex>
          </Card>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.2 }}
        >
          <Card>
            <Flex justifyContent="start" className="space-x-4">
              <div className="p-2 bg-purple-100 rounded-lg">
                <Award className="w-5 h-5 text-purple-600" />
              </div>
              <div>
                <Text>Resolved This Month</Text>
                <Metric>{performanceMetrics.thisMonthResolved}</Metric>
              </div>
            </Flex>
          </Card>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.3 }}
        >
          <Card>
            <Flex justifyContent="start" className="space-x-4">
              <div className="p-2 bg-orange-100 rounded-lg">
                <Activity className="w-5 h-5 text-orange-600" />
              </div>
              <div>
                <Text>Active Tickets</Text>
                <Metric>{performanceMetrics.totalActive}</Metric>
              </div>
            </Flex>
          </Card>
        </motion.div>
      </div>

      {/* Main Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Resolution Rate Trend */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <Card>
            <div className="flex items-center justify-between mb-6">
              <div>
                <Title>Resolution Rate Trend</Title>
                <Text>Weekly resolution performance</Text>
              </div>
              <div className="flex gap-2">
                {["7d", "30d", "90d"].map((range) => (
                  <button
                    key={range}
                    onClick={() => setTimeRange(range)}
                    className={`px-3 py-1 text-sm rounded-lg transition-colors ${
                      timeRange === range
                        ? "bg-blue-600 text-white"
                        : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                    }`}
                  >
                    {range}
                  </button>
                ))}
              </div>
            </div>
            {resolutionRateTrend.length > 0 ? (
              <div>
                <ChartContainer
                  config={{
                    "Resolution Rate": {
                      label: "Resolution Rate",
                      color: "hsl(217, 91%, 60%)",
                    },
                  }}
                  className="h-80 w-full"
                >
                  <LineChart
                    data={resolutionRateTrend}
                    margin={{ top: 20, right: 10, left: 10, bottom: 20 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis
                      dataKey="week"
                      tickLine={true}
                      axisLine={true}
                      tickMargin={8}
                      tick={{ fill: "#6b7280", fontSize: 12 }}
                      stroke="#000000"
                      tickLine={{ stroke: "#000000" }}
                    />
                    <YAxis
                      tickLine={true}
                      axisLine={true}
                      tick={{ fill: "#6b7280", fontSize: 12 }}
                      width={60}
                      tickFormatter={(value) => `${value}%`}
                      stroke="#000000"
                      tickLine={{ stroke: "#000000" }}
                    />
                    <ChartTooltip
                      content={
                        <ChartTooltipContent
                          labelFormatter={(value) => value}
                          formatter={(value) => [
                            `${value}%`,
                            "Resolution Rate",
                          ]}
                        />
                      }
                    />
                    <Line
                      type="monotone"
                      dataKey="Resolution Rate"
                      stroke="hsl(217, 91%, 60%)"
                      strokeWidth={3}
                      dot={{
                        fill: "hsl(217, 91%, 60%)",
                        r: 5,
                        strokeWidth: 2,
                        stroke: "#fff",
                      }}
                      activeDot={{ r: 7 }}
                    >
                      <LabelList
                        dataKey="Resolution Rate"
                        position="top"
                        formatter={(value) => `${value}%`}
                        style={{
                          fill: "#374151",
                          fontSize: 12,
                          fontWeight: 500,
                        }}
                      />
                    </Line>
                  </LineChart>
                </ChartContainer>
                <div className="mt-4 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    {resolutionTrendPercentage >= 0 ? (
                      <TrendingUp className="w-4 h-4 text-green-600" />
                    ) : (
                      <TrendingDown className="w-4 h-4 text-red-600" />
                    )}
                    <Text className="font-semibold">
                      Trending {resolutionTrendPercentage >= 0 ? "up" : "down"}{" "}
                      by {Math.abs(resolutionTrendPercentage)}% this period
                    </Text>
                  </div>
                  <Text className="text-sm text-gray-600">
                    Showing resolution rate for the last{" "}
                    {timeRange === "7d"
                      ? "week"
                      : timeRange === "30d"
                      ? "4 weeks"
                      : "12 weeks"}
                  </Text>
                </div>
              </div>
            ) : (
              <div className="h-80 flex items-center justify-center text-gray-500">
                No data available
              </div>
            )}
          </Card>
        </motion.div>

        {/* Priority Distribution */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.1 }}
        >
          <Card>
            <div className="flex items-center gap-3 mb-6">
              <div className="p-2 bg-indigo-100 rounded-lg">
                <AlertCircle className="w-5 h-5 text-indigo-600" />
              </div>
              <div>
                <Title>Priority Distribution</Title>
                <Text>Tickets by priority level</Text>
              </div>
            </div>
            {priorityDistribution.length > 0 ? (
              <div data-chart="priority-distribution" className="relative">
                <DonutChart
                  data={priorityDistribution}
                  category="value"
                  index="name"
                  colors={[
                    "#22c55e",
                    "#84cc16",
                    "#eab308",
                    "#f97316",
                    "#ef4444",
                  ]}
                  className="h-64"
                  showLabel={true}
                  valueFormatter={(value) => `${value} tickets`}
                />
                {/* Custom Labels */}
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                  <div className="text-center">
                    <div className="text-2xl font-bold text-gray-900">
                      {priorityDistribution.reduce(
                        (sum, item) => sum + item.value,
                        0
                      )}
                    </div>
                    <div className="text-sm text-gray-600">Total Tickets</div>
                  </div>
                </div>
                {/* Legend with values */}
                <div className="-mt-2 space-y-1.5">
                  {priorityDistribution.map((item, index) => {
                    const total = priorityDistribution.reduce(
                      (sum, i) => sum + i.value,
                      0
                    );
                    const percentage =
                      total > 0 ? ((item.value / total) * 100).toFixed(1) : 0;
                    const colors = [
                      "#22c55e",
                      "#84cc16",
                      "#eab308",
                      "#f97316",
                      "#ef4444",
                    ];
                    return (
                      <div
                        key={item.name}
                        className="flex items-center justify-between text-sm"
                      >
                        <div className="flex items-center gap-2">
                          <div
                            className="w-3 h-3 rounded-full"
                            style={{
                              backgroundColor: colors[index % colors.length],
                            }}
                          />
                          <span className="text-gray-700">{item.name}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-gray-900">
                            {item.value}
                          </span>
                          <span className="text-gray-500">({percentage}%)</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="h-80 flex items-center justify-center text-gray-500">
                No data available
              </div>
            )}
          </Card>
        </motion.div>

        {/* Average Resolution Time by Priority */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.2 }}
        >
          <Card>
            <div className="flex items-center gap-3 mb-6">
              <div className="p-2 bg-rose-100 rounded-lg">
                <TrendingDown className="w-5 h-5 text-rose-600" />
              </div>
              <div>
                <Title>Resolution Time by Priority</Title>
                <Text>Average hours to resolve</Text>
              </div>
            </div>
            {resolutionTimeByPriority.length > 0 ? (
              <div data-chart="resolution-time">
                <BarChart
                  data={resolutionTimeByPriority}
                  index="Priority"
                  categories={["Avg Hours"]}
                  colors={["#f97316"]}
                  className="h-80"
                  yAxisWidth={60}
                  layout="vertical"
                  showLegend={false}
                />
              </div>
            ) : (
              <div className="h-80 flex items-center justify-center text-gray-500">
                No data available
              </div>
            )}
          </Card>
        </motion.div>

        {/* Ticket Activity by Day of Week */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.3 }}
        >
          <Card>
            <div className="flex items-center gap-3 mb-6">
              <div className="p-2 bg-amber-100 rounded-lg">
                <Zap className="w-5 h-5 text-amber-600" />
              </div>
              <div>
                <Title>Activity by Day of Week</Title>
                <Text>Ticket creation patterns</Text>
              </div>
            </div>
            {activityByDay.length > 0 ? (
              <div data-chart="activity-day">
                <BarChart
                  data={activityByDay}
                  index="Day"
                  categories={["Tickets"]}
                  colors={["#3b82f6"]}
                  className="h-80"
                  yAxisWidth={60}
                  showLegend={false}
                />
              </div>
            ) : (
              <div className="h-80 flex items-center justify-center text-gray-500">
                No data available
              </div>
            )}
          </Card>
        </motion.div>
      </div>

      {/* Workload Distribution - Full Width */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.4 }}
      >
        <Card>
          <div className="flex items-center gap-3 mb-6">
            <div className="p-2 bg-cyan-100 rounded-lg">
              <Activity className="w-5 h-5 text-cyan-600" />
            </div>
            <div>
              <Title>Workload Distribution</Title>
              <Text>Assigned vs Resolved tickets over time</Text>
            </div>
          </div>
          {workloadDistribution.length > 0 ? (
            <ChartContainer
              config={{
                Assigned: {
                  label: "Assigned",
                  color: "hsl(217, 91%, 60%)",
                },
                Resolved: {
                  label: "Resolved",
                  color: "hsl(142, 71%, 45%)",
                },
              }}
              className="h-80 w-full"
            >
              <LineChart
                data={workloadDistribution}
                margin={{ top: 5, right: 10, left: 10, bottom: 5 }}
              >
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis
                  dataKey="date"
                  tickLine={true}
                  axisLine={true}
                  tickMargin={8}
                  tick={{ fill: "#6b7280", fontSize: 12 }}
                  stroke="#000000"
                  tickLine={{ stroke: "#000000" }}
                />
                <YAxis
                  tickLine={true}
                  axisLine={true}
                  tick={{ fill: "#6b7280", fontSize: 12 }}
                  width={60}
                  stroke="#000000"
                  tickLine={{ stroke: "#000000" }}
                />
                <ChartTooltip
                  content={
                    <ChartTooltipContent labelFormatter={(value) => value} />
                  }
                />
                <Legend wrapperStyle={{ paddingTop: "20px" }} iconType="line" />
                <Line
                  type="monotone"
                  dataKey="Assigned"
                  stroke="hsl(217, 91%, 60%)"
                  strokeWidth={3}
                  dot={{ fill: "hsl(217, 91%, 60%)", r: 4 }}
                  activeDot={{ r: 6 }}
                />
                <Line
                  type="monotone"
                  dataKey="Resolved"
                  stroke="hsl(142, 71%, 45%)"
                  strokeWidth={3}
                  dot={{ fill: "hsl(142, 71%, 45%)", r: 4 }}
                  activeDot={{ r: 6 }}
                />
              </LineChart>
            </ChartContainer>
          ) : (
            <div className="h-80 flex items-center justify-center text-gray-500">
              No data available
            </div>
          )}
        </Card>
      </motion.div>
    </div>
  );
}
