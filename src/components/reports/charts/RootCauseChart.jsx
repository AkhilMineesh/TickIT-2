"use client";

import React, { useMemo } from "react";
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { ChartContainer } from "@/components/ui/chart";
import { Badge } from "@/components/ui/badge";
import {
  Search,
  TrendingUp,
  Clock,
  AlertTriangle,
  CheckCircle2,
  Activity,
} from "lucide-react";

export function RootCauseChart({ tickets = [], timeRange = "30d" }) {
  // Extract common problems from ticket content/names
  const commonProblems = useMemo(() => {
    const problemKeywords = {};
    const problemPatterns = [
      {
        keywords: ["vpn", "virtual private network", "connection"],
        category: "VPN Issues",
      },
      {
        keywords: ["password", "reset", "login", "authentication"],
        category: "Authentication",
      },
      { keywords: ["email", "outlook", "mail"], category: "Email Issues" },
      { keywords: ["sap", "system", "erp"], category: "SAP Systems" },
      {
        keywords: ["laptop", "computer", "hardware", "device"],
        category: "Hardware",
      },
      { keywords: ["network", "internet", "wifi", "lan"], category: "Network" },
      {
        keywords: ["software", "application", "app", "install"],
        category: "Software",
      },
      { keywords: ["printer", "print"], category: "Printing" },
      {
        keywords: ["access", "permission", "authorization"],
        category: "Access Control",
      },
      {
        keywords: ["server", "database", "system down"],
        category: "Server Issues",
      },
    ];

    tickets.forEach((ticket) => {
      const text = `${ticket.name || ""} ${ticket.content || ""}`.toLowerCase();

      problemPatterns.forEach((pattern) => {
        const matches = pattern.keywords.filter((keyword) =>
          text.includes(keyword)
        );
        if (matches.length > 0) {
          problemKeywords[pattern.category] =
            (problemKeywords[pattern.category] || 0) + 1;
        }
      });
    });

    return Object.entries(problemKeywords)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 10);
  }, [tickets]);

  // Comparison: Last month vs This month (or last period vs current period)
  const trendComparison = useMemo(() => {
    const now = new Date();
    const currentPeriodStart = new Date();
    const previousPeriodStart = new Date();

    if (timeRange === "30d") {
      currentPeriodStart.setDate(now.getDate() - 15); // Last 15 days
      previousPeriodStart.setDate(now.getDate() - 30); // Previous 15 days
    } else if (timeRange === "7d") {
      currentPeriodStart.setDate(now.getDate() - 3); // Last 3 days
      previousPeriodStart.setDate(now.getDate() - 7); // Previous 3 days
    } else {
      currentPeriodStart.setDate(now.getDate() - 30); // Last 30 days
      previousPeriodStart.setDate(now.getDate() - 60); // Previous 30 days
    }

    const currentPeriodTickets = tickets.filter((t) => {
      const created = new Date(t.created_at);
      return created >= currentPeriodStart;
    });

    const previousPeriodTickets = tickets.filter((t) => {
      const created = new Date(t.created_at);
      return created >= previousPeriodStart && created < currentPeriodStart;
    });

    // Count high priority issues in each period (High + Very High)
    const countHighPriorityIssues = (ticketList) => {
      return ticketList.filter((t) => {
        const priority = (t.priority_label || t.priority || "").toLowerCase();
        return priority.includes("high") || priority.includes("very high");
      }).length;
    };

    const currentHighPriority = countHighPriorityIssues(currentPeriodTickets);
    const previousHighPriority = countHighPriorityIssues(previousPeriodTickets);

    // Get high priority tickets for detailed analysis
    const getHighPriorityTickets = (ticketList) => {
      return ticketList.filter((t) => {
        const priority = (t.priority_label || t.priority || "").toLowerCase();
        return priority.includes("high") || priority.includes("very high");
      });
    };

    const currentHighPriorityTickets =
      getHighPriorityTickets(currentPeriodTickets);
    const previousHighPriorityTickets = getHighPriorityTickets(
      previousPeriodTickets
    );

    // Calculate period duration in days
    const currentPeriodDays = Math.ceil(
      (now - currentPeriodStart) / (1000 * 60 * 60 * 24)
    );
    const previousPeriodDays = Math.ceil(
      (currentPeriodStart - previousPeriodStart) / (1000 * 60 * 60 * 24)
    );

    // Calculate average per day
    const currentAvgPerDay =
      currentPeriodDays > 0
        ? (currentHighPriority / currentPeriodDays).toFixed(2)
        : 0;
    const previousAvgPerDay =
      previousPeriodDays > 0
        ? (previousHighPriority / previousPeriodDays).toFixed(2)
        : 0;

    // Get status breakdown for current period
    const getStatusBreakdown = (ticketList) => {
      const breakdown = {};
      ticketList.forEach((t) => {
        const status = t.status_label || t.status || "Unknown";
        breakdown[status] = (breakdown[status] || 0) + 1;
      });
      return breakdown;
    };

    // Get priority breakdown
    const getPriorityBreakdown = (ticketList) => {
      const breakdown = {};
      ticketList.forEach((t) => {
        const priority = t.priority_label || t.priority || "Unknown";
        breakdown[priority] = (breakdown[priority] || 0) + 1;
      });
      return breakdown;
    };

    // Calculate resolution metrics
    const getResolutionMetrics = (ticketList) => {
      const resolved = ticketList.filter((t) => {
        const status = (t.status_label || t.status || "").toLowerCase();
        return status.includes("solved") || status.includes("closed");
      });

      const avgResolutionHours =
        resolved.length > 0
          ? resolved.reduce((sum, t) => {
              const created = new Date(t.created_at);
              const updated = new Date(t.updated_at);
              return sum + (updated - created) / (1000 * 60 * 60);
            }, 0) / resolved.length
          : 0;

      return {
        total: ticketList.length,
        resolved: resolved.length,
        pending: ticketList.length - resolved.length,
        resolutionRate:
          ticketList.length > 0
            ? (resolved.length / ticketList.length) * 100
            : 0,
        avgResolutionHours: avgResolutionHours.toFixed(1),
      };
    };

    return {
      current: currentHighPriority,
      previous: previousHighPriority,
      change: currentHighPriority - previousHighPriority,
      changePercent:
        previousHighPriority > 0
          ? (
              ((currentHighPriority - previousHighPriority) /
                previousHighPriority) *
              100
            ).toFixed(1)
          : currentHighPriority > 0
          ? "100"
          : "0",
      currentAvgPerDay,
      previousAvgPerDay,
      currentPeriodDays,
      previousPeriodDays,
      currentPeriodStart: currentPeriodStart.toISOString().split("T")[0],
      previousPeriodStart: previousPeriodStart.toISOString().split("T")[0],
      currentPeriodEnd: now.toISOString().split("T")[0],
      previousPeriodEnd: currentPeriodStart.toISOString().split("T")[0],
      currentStatusBreakdown: getStatusBreakdown(currentHighPriorityTickets),
      previousStatusBreakdown: getStatusBreakdown(previousHighPriorityTickets),
      currentPriorityBreakdown: getPriorityBreakdown(
        currentHighPriorityTickets
      ),
      currentResolution: getResolutionMetrics(currentHighPriorityTickets),
    };
  }, [tickets, timeRange]);

  // Weekly trend data for high priority issues
  const weeklyTrend = useMemo(() => {
    const now = new Date();
    const weeks = [];
    const weekCount = timeRange === "7d" ? 2 : timeRange === "30d" ? 4 : 8;

    for (let i = weekCount - 1; i >= 0; i--) {
      const weekStart = new Date(now);
      weekStart.setDate(now.getDate() - i * 7 - 7);
      weekStart.setHours(0, 0, 0, 0);

      const weekEnd = new Date(weekStart);
      weekEnd.setDate(weekStart.getDate() + 7);

      const weekHighPriorityTickets = tickets
        .filter((t) => {
          const created = new Date(t.created_at);
          return created >= weekStart && created < weekEnd;
        })
        .filter((t) => {
          const priority = (t.priority_label || t.priority || "").toLowerCase();
          return priority.includes("high") || priority.includes("very high");
        });

      weeks.push({
        week: `W${weekCount - i}`,
        date: weekStart.toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
        }),
        count: weekHighPriorityTickets.length,
      });
    }

    return weeks;
  }, [tickets, timeRange]);

  const chartConfig = {
    value: {
      label: "Occurrences",
      color: "var(--color-chart-1)",
    },
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold mb-2">
          Root Cause & Trending Problems
        </h2>
        <p className="text-muted-foreground">
          Identify common issues and track problem trends
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Most Common Problems */}
        <Card className="flex flex-col">
          <CardHeader className="shrink-0 relative">
            <div className="flex items-center justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <Search className="w-5 h-5 text-primary" />
                  <CardTitle>Most Common Problems</CardTitle>
                </div>
                <CardDescription>
                  Top recurring issues identified from ticket content
                </CardDescription>
              </div>
              <div className="flex flex-col items-end gap-2 text-xs text-muted-foreground">
                <div className="flex items-center gap-2 min-w-fit">
                  <div className="h-3 w-3 shrink-0 rounded-sm bg-primary/20 border border-primary/40"></div>
                  <span className="whitespace-nowrap">
                    Number of Occurrences
                  </span>
                </div>
                <div className="flex items-center gap-2 min-w-fit">
                  <div className="h-3 w-3 shrink-0 rounded-sm bg-primary/20 border border-primary/40"></div>
                  <span className="whitespace-nowrap">Problem Category</span>
                </div>
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-4">
            <ChartContainer config={chartConfig} className="h-[400px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={commonProblems}
                  layout="vertical"
                  margin={{ top: 20, right: 50, left: 80, bottom: 20 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                  <XAxis
                    type="number"
                    stroke="var(--muted-foreground)"
                    tick={{ fill: "var(--muted-foreground)" }}
                  />
                  <YAxis
                    dataKey="name"
                    type="category"
                    stroke="var(--muted-foreground)"
                    tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
                    width={80}
                  />
                  <Tooltip
                    content={({ active, payload }) => {
                      if (active && payload && payload.length) {
                        return (
                          <div className="rounded-lg border bg-background p-2 shadow-sm">
                            <div className="font-medium">
                              {payload[0].payload.name}
                            </div>
                            <div className="text-sm text-muted-foreground">
                              {payload[0].value} occurrence
                              {payload[0].value !== 1 ? "s" : ""}
                            </div>
                          </div>
                        );
                      }
                      return null;
                    }}
                  />
                  <Bar
                    dataKey="value"
                    fill="var(--color-chart-1)"
                    radius={[0, 8, 8, 0]}
                    barSize={40}
                  />
                </BarChart>
              </ResponsiveContainer>
            </ChartContainer>
          </CardContent>
        </Card>

        {/* Trend Comparison */}
        <Card className="flex flex-col">
          <CardHeader className="shrink-0">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-primary" />
              <CardTitle>High Priority Issues Analysis</CardTitle>
            </div>
            <CardDescription>
              Weekly trend and detailed breakdown of high priority tickets
            </CardDescription>
          </CardHeader>
          <CardContent className="p-4">
            <div className="space-y-3">
              {/* Key Metrics */}
              <div className="grid grid-cols-3 gap-2 shrink-0">
                <div className="p-2 border rounded-lg text-center">
                  <div className="text-xl font-bold">
                    {trendComparison.current}
                  </div>
                  <div className="text-xs text-muted-foreground mt-0.5">
                    Total
                  </div>
                </div>
                <div className="p-2 border rounded-lg text-center">
                  <div className="text-xl font-bold flex items-center justify-center gap-1">
                    {trendComparison.change >= 0 ? (
                      <TrendingUp className="w-3 h-3 text-red-500" />
                    ) : (
                      <TrendingUp className="w-3 h-3 text-green-500 rotate-180" />
                    )}
                    {trendComparison.change >= 0 ? "+" : ""}
                    {trendComparison.change}
                  </div>
                  <div className="text-xs text-muted-foreground mt-0.5">
                    Change
                  </div>
                </div>
                <div className="p-2 border rounded-lg text-center">
                  <div className="text-xl font-bold">
                    {trendComparison.currentResolution.resolutionRate.toFixed(
                      0
                    )}
                    %
                  </div>
                  <div className="text-xs text-muted-foreground mt-0.5">
                    Resolved
                  </div>
                </div>
              </div>

              {/* Weekly Trend Chart */}
              <div className="space-y-1">
                <p className="text-xs font-semibold text-muted-foreground">
                  Weekly Trend
                </p>
                <ChartContainer
                  config={{
                    count: {
                      label: "High Priority Tickets",
                      color: "hsl(var(--chart-1))",
                    },
                  }}
                  className="h-[180px]"
                >
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart
                      data={weeklyTrend}
                      margin={{ top: 10, right: 10, left: 0, bottom: 0 }}
                    >
                      <defs>
                        <linearGradient
                          id="highPriorityGradient"
                          x1="0"
                          y1="0"
                          x2="0"
                          y2="1"
                        >
                          <stop
                            offset="5%"
                            stopColor="#ea580c"
                            stopOpacity={0.8}
                          />
                          <stop
                            offset="95%"
                            stopColor="#ea580c"
                            stopOpacity={0.1}
                          />
                        </linearGradient>
                      </defs>
                      <CartesianGrid
                        strokeDasharray="3 3"
                        stroke="var(--border)"
                      />
                      <XAxis
                        dataKey="week"
                        tick={{ fontSize: 12 }}
                        stroke="var(--muted-foreground)"
                      />
                      <YAxis
                        tick={{ fontSize: 12 }}
                        stroke="var(--muted-foreground)"
                      />
                      <Tooltip
                        content={({ active, payload }) => {
                          if (active && payload && payload.length) {
                            return (
                              <div className="rounded-lg border bg-background p-2 shadow-sm">
                                <div className="text-sm font-medium">
                                  {payload[0].payload.date}
                                </div>
                                <div className="text-sm text-muted-foreground">
                                  {payload[0].value} high priority tickets
                                </div>
                              </div>
                            );
                          }
                          return null;
                        }}
                      />
                      <Area
                        type="monotone"
                        dataKey="count"
                        stroke="#ea580c"
                        fill="url(#highPriorityGradient)"
                        strokeWidth={2}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </ChartContainer>
              </div>

              {/* Compact Resolution Metrics */}
              <div className="grid grid-cols-2 gap-2 pt-2 border-t shrink-0">
                <div>
                  <div className="text-xs text-muted-foreground mb-1">
                    Resolution Time
                  </div>
                  <div className="text-sm font-semibold">
                    {trendComparison.currentResolution.avgResolutionHours}h
                  </div>
                </div>
                <div>
                  <div className="text-xs text-muted-foreground mb-1">
                    Status
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-3 h-3 text-green-600" />
                    <span className="text-xs">
                      {trendComparison.currentResolution.resolved}/
                      {trendComparison.currentResolution.total}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Top Problems Summary */}
        <Card>
          <CardHeader>
            <CardTitle>Top Problems Summary</CardTitle>
            <CardDescription>Overview of most common issues</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3 min-h-[300px] max-h-[400px] overflow-y-auto">
              {commonProblems.slice(0, 10).map((problem, index) => (
                <div
                  key={problem.name}
                  className="flex items-center justify-between p-3 border rounded-lg"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-sm font-semibold text-primary">
                      {index + 1}
                    </div>
                    <div>
                      <div className="font-medium">{problem.name}</div>
                    </div>
                  </div>
                  <Badge variant="outline">{problem.value}</Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Problem Categories Overview */}
        <Card className="flex flex-col h-full">
          <CardHeader className="shrink-0">
            <CardTitle>Problem Categories</CardTitle>
            <CardDescription>Distribution of issue types</CardDescription>
          </CardHeader>
          <CardContent className="flex-1 overflow-y-auto min-h-[400px] max-h-[500px]">
            <div className="space-y-4">
              {/* Main Stats */}
              <div className="text-center border-b pb-4">
                <div className="text-5xl font-bold mb-2">
                  {commonProblems.length}
                </div>
                <p className="text-sm text-muted-foreground mb-1">
                  Problem Categories Identified
                </p>
                <p className="text-xs text-muted-foreground">
                  Total occurrences:{" "}
                  <span className="font-semibold">
                    {commonProblems.reduce((sum, p) => sum + p.value, 0)}
                  </span>
                </p>
              </div>

              {/* Insights */}
              <div className="space-y-3">
                {commonProblems.length > 0 && (
                  <>
                    {/* Average per Category */}
                    <div className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
                      <span className="text-sm text-muted-foreground">
                        Avg. per category
                      </span>
                      <span className="font-semibold">
                        {(
                          commonProblems.reduce((sum, p) => sum + p.value, 0) /
                          commonProblems.length
                        ).toFixed(1)}
                      </span>
                    </div>

                    {/* Top Category */}
                    {commonProblems[0] && (
                      <div className="space-y-2">
                        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                          Most Common Issue
                        </p>
                        <div className="p-3 border rounded-lg">
                          <div className="flex items-center justify-between mb-2">
                            <span className="font-medium">
                              {commonProblems[0].name}
                            </span>
                            <Badge variant="outline" className="font-semibold">
                              {commonProblems[0].value}
                            </Badge>
                          </div>
                          <div className="w-full bg-muted rounded-full h-2">
                            <div
                              className="bg-primary h-2 rounded-full transition-all"
                              style={{
                                width: `${
                                  (commonProblems[0].value /
                                    commonProblems.reduce(
                                      (sum, p) => sum + p.value,
                                      0
                                    )) *
                                  100
                                }%`,
                              }}
                            />
                          </div>
                          <p className="text-xs text-muted-foreground mt-2">
                            {(
                              (commonProblems[0].value /
                                commonProblems.reduce(
                                  (sum, p) => sum + p.value,
                                  0
                                )) *
                              100
                            ).toFixed(1)}
                            % of all issues
                          </p>
                        </div>
                      </div>
                    )}

                    {/* Top 3 Breakdown */}
                    {commonProblems.length >= 3 && (
                      <div className="space-y-2">
                        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                          Top 3 Categories
                        </p>
                        <div className="space-y-2">
                          {commonProblems.slice(0, 3).map((problem, idx) => {
                            const total = commonProblems.reduce(
                              (sum, p) => sum + p.value,
                              0
                            );
                            const percentage = (
                              (problem.value / total) *
                              100
                            ).toFixed(1);
                            return (
                              <div
                                key={problem.name}
                                className="flex items-center justify-between p-2.5 border rounded-lg hover:bg-accent/50 transition-colors"
                              >
                                <div className="flex items-center gap-2 min-w-0 flex-1">
                                  <div className="w-6 h-6 rounded-full bg-primary/10 flex items-center justify-center text-xs font-semibold text-primary shrink-0">
                                    {idx + 1}
                                  </div>
                                  <span className="text-sm font-medium truncate">
                                    {problem.name}
                                  </span>
                                </div>
                                <div className="flex items-center gap-3 shrink-0">
                                  <span className="text-xs text-muted-foreground">
                                    {percentage}%
                                  </span>
                                  <Badge variant="outline" className="text-xs">
                                    {problem.value}
                                  </Badge>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </>
                )}

                {commonProblems.length === 0 && (
                  <div className="text-center py-8 text-muted-foreground">
                    <p className="text-sm">No problem categories identified</p>
                    <p className="text-xs mt-1">
                      Categories will appear as tickets are analyzed
                    </p>
                  </div>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
