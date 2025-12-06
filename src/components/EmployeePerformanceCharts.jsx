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
    RadarChart,
    Radar,
    PolarGrid,
    PolarAngleAxis,
    PolarRadiusAxis,
    ResponsiveContainer,
} from "recharts";
import {
    ChartContainer,
    ChartTooltip,
    ChartTooltipContent,
} from "@/components/ui/chart";
import {
    Target,
    Clock,
    Award,
    Activity,
    AlertCircle,
    TrendingUp,
    TrendingDown,
} from "lucide-react";

export default function EmployeePerformanceCharts({ tickets, user }) {
    const [timeRange, setTimeRange] = useState("30d");

    // Filter tickets assigned to the current user - NO MOCK DATA
    const myTickets = useMemo(() => {
        if (!user || !tickets || tickets.length === 0) {
            return [];
        }

        const userId = user.user_id ? String(user.user_id).toLowerCase() : null;
        const userEmail = user.email ? String(user.email).toLowerCase() : null;
        const username = user.username ? String(user.username).toLowerCase() : null;

        return tickets.filter((ticket) => {
            const assignedTo = ticket._users_id_assign;
            if (!assignedTo) return false;
            const assignedToStr = String(assignedTo).toLowerCase();
            return (
                (userId && assignedToStr === userId) ||
                (userEmail && assignedToStr === userEmail) ||
                (username && assignedToStr === username)
            );
        });
    }, [tickets, user]);

    // 1. Performance Metrics KPIs - Using real ticket data
    const performanceMetrics = useMemo(() => {
        const solvedTickets = myTickets.filter(
            (t) =>
                (t.status_label || t.status || "").toLowerCase().includes("solved") ||
                (t.status_label || t.status || "").toLowerCase().includes("closed")
        );
        const totalTickets = myTickets.length;
        const resolutionRate =
            totalTickets > 0 ? (solvedTickets.length / totalTickets) * 100 : 0;

        // Calculate average resolution time from real ticket timestamps
        let totalResolutionTime = 0;
        let resolvedCount = 0;
        solvedTickets.forEach((ticket) => {
            const created = new Date(ticket.created_at);
            const resolved = ticket.resolved_at
                ? new Date(ticket.resolved_at)
                : ticket.updated_at
                    ? new Date(ticket.updated_at)
                    : null;

            if (resolved) {
                const hours = (resolved.getTime() - created.getTime()) / (1000 * 60 * 60);
                if (hours > 0) {
                    totalResolutionTime += hours;
                    resolvedCount++;
                }
            }
        });
        const avgResolutionTime =
            resolvedCount > 0 ? totalResolutionTime / resolvedCount : 0;

        // Tickets resolved this month
        const now = new Date();
        const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
        const thisMonthResolved = solvedTickets.filter((t) => {
            const resolved = t.resolved_at
                ? new Date(t.resolved_at)
                : t.updated_at && (t.status_label || "").toLowerCase().includes("solved")
                    ? new Date(t.updated_at)
                    : null;
            return resolved && resolved >= startOfMonth;
        }).length;

        return {
            resolutionRate: Math.round(resolutionRate),
            avgResolutionTime: Math.round(avgResolutionTime),
            thisMonthResolved,
            totalActive: totalTickets - solvedTickets.length,
        };
    }, [myTickets]);

    // 2. Resolution Rate Trend - Real weekly calculations
    const resolutionRateTrend = useMemo(() => {
        const now = new Date();
        let weeksBack = 12;
        if (timeRange === "7d") weeksBack = 1;
        else if (timeRange === "30d") weeksBack = 4;
        else if (timeRange === "90d") weeksBack = 12;

        const finalData = [];

        for (let i = weeksBack - 1; i >= 0; i--) {
            const weekStart = new Date(now);
            weekStart.setDate(now.getDate() - (i * 7) - 7);
            weekStart.setHours(0, 0, 0, 0);

            const weekEnd = new Date(weekStart);
            weekEnd.setDate(weekStart.getDate() + 7);

            // Filter tickets created in this week
            const weekTickets = myTickets.filter((t) => {
                const created = new Date(t.created_at);
                return created >= weekStart && created < weekEnd;
            });

            // Count resolved tickets in this week
            const resolvedTickets = weekTickets.filter(
                (t) =>
                    (t.status_label || t.status || "").toLowerCase().includes("solved") ||
                    (t.status_label || t.status || "").toLowerCase().includes("closed")
            );

            const resolutionRate =
                weekTickets.length > 0
                    ? Math.round((resolvedTickets.length / weekTickets.length) * 100)
                    : 0;

            finalData.push({
                week: `W${weeksBack - i}`,
                "Resolution Rate": resolutionRate,
                "Tickets Resolved": resolvedTickets.length,
            });
        }

        return finalData;
    }, [myTickets, timeRange]);

    // Calculate trend percentage
    const resolutionTrendPercentage = useMemo(() => {
        if (resolutionRateTrend.length < 2) return 0;
        const first = resolutionRateTrend[0]["Resolution Rate"];
        const last =
            resolutionRateTrend[resolutionRateTrend.length - 1]["Resolution Rate"];
        if (first === 0) return 0;
        const change = ((last - first) / first) * 100;
        return Math.round(change * 10) / 10;
    }, [resolutionRateTrend]);

    // 3. Resolution Time by Priority - Real data from tickets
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
                const priority = ticket.priority_id || ticket.priority || 3;
                const created = new Date(ticket.created_at);
                const resolved = ticket.resolved_at
                    ? new Date(ticket.resolved_at)
                    : ticket.updated_at
                        ? new Date(ticket.updated_at)
                        : null;

                if (resolved) {
                    const hours = (resolved.getTime() - created.getTime()) / (1000 * 60 * 60);
                    if (hours > 0) {
                        priorityData[priority].total += hours;
                        priorityData[priority].count++;
                    }
                }
            });

        const data = [1, 2, 3, 4, 5].map((priority) => {
            const dataEntry = priorityData[priority];
            const avgHours =
                dataEntry.count > 0 ? Math.round(dataEntry.total / dataEntry.count) : 0;
            return {
                subject: priorityMap[priority] || `Priority ${priority}`,
                value: avgHours,
            };
        });

        const maxValue = Math.max(...data.map((d) => d.value), 100);
        const fullMark = Math.max(Math.ceil(maxValue * 1.2), 100);

        return data.map((item) => ({
            ...item,
            fullMark,
        }));
    }, [myTickets]);

    // 4. Workload Distribution - Real daily data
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

            buckets.push({
                date: date.toLocaleDateString("en-US", {
                    month: "short",
                    day: "numeric",
                }),
                Assigned: assigned.length,
                Resolved: resolved.length,
            });
        }

        return buckets;
    }, [myTickets, timeRange]);

    // 5. Priority Distribution - Real counts
    const priorityDistribution = useMemo(() => {
        const priorityCounts = {
            "Very Low": 0,
            Low: 0,
            Medium: 0,
            High: 0,
            "Very High": 0,
        };

        myTickets.forEach((ticket) => {
            const priorityId = ticket.priority_id || ticket.priority || 3;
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

    // 6. Tickets by Category - Real category data
    const ticketsByCategory = useMemo(() => {
        const categoryCounts = {};

        myTickets.forEach((ticket) => {
            const category =
                ticket.itilcategory_label ||
                ticket.itilcategories_label ||
                ticket.category_label ||
                ticket.itilcategory ||
                ticket.itilcategories ||
                ticket.category ||
                "Uncategorized";

            const categoryName = category ? String(category).trim() : "Uncategorized";
            categoryCounts[categoryName] = (categoryCounts[categoryName] || 0) + 1;
        });

        const sortedCategories = Object.entries(categoryCounts).sort(
            ([, a], [, b]) => b - a
        );

        return sortedCategories.map(([name, value]) => ({
            Category: name.length > 25 ? name.substring(0, 25) + "..." : name,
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
                    <div className="rounded-3xl border border-border/50 backdrop-blur-sm bg-card/50 shadow-lg overflow-hidden">
                        <Card className="border-0 bg-transparent shadow-none">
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
                    </div>
                </motion.div>

                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5, delay: 0.1 }}
                >
                    <div className="rounded-3xl border border-border/50 backdrop-blur-sm bg-card/50 shadow-lg overflow-hidden">
                        <Card className="border-0 bg-transparent shadow-none">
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
                    </div>
                </motion.div>

                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5, delay: 0.2 }}
                >
                    <div className="rounded-3xl border border-border/50 backdrop-blur-sm bg-card/50 shadow-lg overflow-hidden">
                        <Card className="border-0 bg-transparent shadow-none">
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
                    </div>
                </motion.div>

                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5, delay: 0.3 }}
                >
                    <div className="rounded-3xl border border-border/50 backdrop-blur-sm bg-card/50 shadow-lg overflow-hidden">
                        <Card className="border-0 bg-transparent shadow-none">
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
                    </div>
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
                    <div className="rounded-3xl border border-border/50 backdrop-blur-sm bg-card/50 shadow-lg overflow-hidden">
                        <Card className="border-0 bg-transparent shadow-none">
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
                                            className={`px-3 py-1 text-sm rounded-lg transition-colors ${timeRange === range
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
                                        <ResponsiveContainer width="100%" height="100%">
                                            <LineChart
                                                data={resolutionRateTrend}
                                                margin={{ top: 30, right: 10, left: 20, bottom: 50 }}
                                            >
                                                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                                                <XAxis
                                                    dataKey="week"
                                                    tickLine={{ stroke: "#000000" }}
                                                    axisLine={true}
                                                    tickMargin={8}
                                                    tick={{ fill: "#6b7280", fontSize: 12 }}
                                                    stroke="#000000"
                                                    label={{
                                                        value: "Week",
                                                        position: "insideBottom",
                                                        offset: -10,
                                                        style: {
                                                            textAnchor: "middle",
                                                            fill: "#374151",
                                                            fontSize: 14,
                                                            fontWeight: 500,
                                                        },
                                                    }}
                                                />
                                                <YAxis
                                                    tickLine={{ stroke: "#000000" }}
                                                    axisLine={true}
                                                    tick={{ fill: "#6b7280", fontSize: 12 }}
                                                    width={60}
                                                    tickFormatter={(value) => `${value}%`}
                                                    stroke="#000000"
                                                    label={{
                                                        value: "Resolution Rate (%)",
                                                        angle: -90,
                                                        position: "insideLeft",
                                                        style: {
                                                            textAnchor: "middle",
                                                            fill: "#374151",
                                                            fontSize: 14,
                                                            fontWeight: 500,
                                                        },
                                                    }}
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
                                                            fontSize: 11,
                                                            fontWeight: 500,
                                                        }}
                                                        offset={10}
                                                    />
                                                </Line>
                                            </LineChart>
                                        </ResponsiveContainer>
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
                    </div>
                </motion.div>

                {/* Priority Distribution */}
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5, delay: 0.1 }}
                >
                    <div className="rounded-3xl border border-border/50 backdrop-blur-sm bg-card/50 shadow-lg overflow-hidden">
                        <Card className="border-0 bg-transparent shadow-none">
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
                                <div className="relative w-full">
                                    <div className="w-full">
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
                                            className="h-64 w-full"
                                            showLabel={true}
                                            valueFormatter={(value) => `${value} tickets`}
                                        />
                                    </div>
                                    <div className="absolute inset-0 flex items-center justify-center pointer-events-none" style={{ top: 0, height: '256px' }}>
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
                                    <div className="mt-4 space-y-1.5">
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
                    </div>
                </motion.div>

                {/* Resolution Time by Priority */}
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5, delay: 0.2 }}
                >
                    <div className="rounded-3xl border border-border/50 backdrop-blur-sm bg-card/50 shadow-lg overflow-hidden">
                        <Card className="border-0 bg-transparent shadow-none">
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
                                <div className="h-96">
                                    <ChartContainer
                                        config={{
                                            resolutionTime: {
                                                label: "Avg Hours",
                                                color: "hsl(217, 91%, 60%)",
                                            },
                                        }}
                                        className="h-full w-full"
                                    >
                                        <ResponsiveContainer width="100%" height="100%">
                                            <RadarChart data={resolutionTimeByPriority}>
                                                <PolarGrid stroke="#e5e7eb" />
                                                <PolarAngleAxis
                                                    dataKey="subject"
                                                    tick={{ fill: "#374151", fontSize: 12 }}
                                                />
                                                <PolarRadiusAxis
                                                    angle={90}
                                                    tick={{ fill: "#6b7280", fontSize: 10 }}
                                                />
                                                <Radar
                                                    name="Avg Hours"
                                                    dataKey="value"
                                                    stroke="#3b82f6"
                                                    fill="#3b82f6"
                                                    fillOpacity={0.6}
                                                    strokeWidth={2}
                                                />
                                                <ChartTooltip
                                                    content={({ active, payload }) => {
                                                        if (active && payload && payload.length) {
                                                            return (
                                                                <div className="rounded-lg border bg-white p-2 shadow-md">
                                                                    <p className="font-semibold text-gray-900">
                                                                        {payload[0].payload.subject}
                                                                    </p>
                                                                    <p className="text-sm text-blue-600">
                                                                        {payload[0].value} hours
                                                                    </p>
                                                                </div>
                                                            );
                                                        }
                                                        return null;
                                                    }}
                                                />
                                            </RadarChart>
                                        </ResponsiveContainer>
                                    </ChartContainer>
                                </div>
                            ) : (
                                <div className="h-96 flex items-center justify-center text-gray-500">
                                    No data available
                                </div>
                            )}
                        </Card>
                    </div>
                </motion.div>

                {/* Tickets by Category */}
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5, delay: 0.3 }}
                >
                    <div className="rounded-3xl border border-border/50 backdrop-blur-sm bg-card/50 shadow-lg overflow-hidden">
                        <Card className="border-0 bg-transparent shadow-none">
                            <div className="flex items-center gap-3 mb-6">
                                <div className="p-2 bg-amber-100 rounded-lg">
                                    <AlertCircle className="w-5 h-5 text-amber-600" />
                                </div>
                                <div>
                                    <Title>Tickets by Category</Title>
                                    <Text>Distribution of tickets by issue type</Text>
                                </div>
                            </div>
                            {ticketsByCategory.length > 0 ? (
                                <div className="w-full">
                                    <BarChart
                                        data={ticketsByCategory}
                                        index="Category"
                                        categories={["Tickets"]}
                                        colors={["#f97316"]}
                                        className="h-96 w-full"
                                        yAxisWidth={140}
                                        layout="vertical"
                                        showLegend={false}
                                        showXAxis={true}
                                        showYAxis={true}
                                    />
                                </div>
                            ) : (
                                <div className="h-80 flex items-center justify-center text-gray-500">
                                    No data available
                                </div>
                            )}
                        </Card>
                    </div>
                </motion.div>
            </div>

            {/* Workload Distribution - Full Width */}
            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.4 }}
            >
                <div className="rounded-3xl border border-border/50 backdrop-blur-sm bg-card/50 shadow-lg overflow-hidden">
                    <Card className="border-0 bg-transparent shadow-none">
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
                                <ResponsiveContainer width="100%" height="100%">
                                    <LineChart
                                        data={workloadDistribution}
                                        margin={{ top: 5, right: 10, left: 20, bottom: 50 }}
                                    >
                                        <CartesianGrid strokeDasharray="3 3" vertical={false} />
                                        <XAxis
                                            dataKey="date"
                                            tickLine={{ stroke: "#000000" }}
                                            axisLine={true}
                                            tickMargin={8}
                                            tick={{ fill: "#6b7280", fontSize: 12 }}
                                            stroke="#000000"
                                            label={{
                                                value: "Date",
                                                position: "insideBottom",
                                                offset: -10,
                                                style: {
                                                    textAnchor: "middle",
                                                    fill: "#374151",
                                                    fontSize: 14,
                                                    fontWeight: 500,
                                                },
                                            }}
                                        />
                                        <YAxis
                                            tickLine={{ stroke: "#000000" }}
                                            axisLine={true}
                                            tick={{ fill: "#6b7280", fontSize: 12 }}
                                            width={60}
                                            stroke="#000000"
                                            label={{
                                                value: "Number of Tickets",
                                                angle: -90,
                                                position: "insideLeft",
                                                style: {
                                                    textAnchor: "middle",
                                                    fill: "#374151",
                                                    fontSize: 14,
                                                    fontWeight: 500,
                                                },
                                            }}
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
                                </ResponsiveContainer>
                            </ChartContainer>
                        ) : (
                            <div className="h-80 flex items-center justify-center text-gray-500">
                                No data available
                            </div>
                        )}
                    </Card>
                </div>
            </motion.div>
        </div>
    );
}
