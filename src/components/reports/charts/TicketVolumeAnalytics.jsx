"use client";

import React, { useMemo } from "react";
import {
  LineChart,
  Line,
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  ChartLegend,
  ChartLegendContent,
} from "@/components/ui/chart";
import {
  TrendingUp,
  BarChart3,
  PieChart as PieChartIcon,
  Target,
  TrendingDown,
  Layers,
} from "lucide-react";

const COLORS = [
  "#3b82f6", // Blue
  "#10b981", // Green
  "#f59e0b", // Amber
  "#ef4444", // Red
  "#8b5cf6", // Purple
  "#ec4899", // Pink
  "#06b6d4", // Cyan
  "#f97316", // Orange
  "#84cc16", // Lime
  "#6366f1", // Indigo
];

export function TicketVolumeAnalytics({ tickets = [] }) {
  // 1. Line Chart: Tickets per day/week/month
  const ticketsOverTime = useMemo(() => {
    const now = new Date();
    const buckets = new Map();

    // Create 30-day buckets
    for (let i = 29; i >= 0; i--) {
      const date = new Date(now);
      date.setDate(now.getDate() - i);
      date.setHours(0, 0, 0, 0);
      const key = date.toISOString().split("T")[0];
      buckets.set(key, {
        date: date.toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
        }),
        count: 0,
      });
    }

    tickets.forEach((ticket) => {
      const ticketDate = new Date(ticket.created_at);
      ticketDate.setHours(0, 0, 0, 0);
      const key = ticketDate.toISOString().split("T")[0];
      if (buckets.has(key)) {
        buckets.get(key).count++;
      }
    });

    return Array.from(buckets.values());
  }, [tickets]);

  // 2. Bar Chart: Tickets by source (GLPI, Solman, Email, Chatbot)
  const ticketsBySource = useMemo(() => {
    const sourceCounts = {};

    tickets.forEach((ticket) => {
      const source = ticket._is_solman
        ? "Solman"
        : ticket.requesttypes_label || "GLPI";
      sourceCounts[source] = (sourceCounts[source] || 0) + 1;
    });

    return Object.entries(sourceCounts)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);
  }, [tickets]);

  // 3. Pie Chart: Tickets by domain (itilcategory_label)
  const ticketsByDomain = useMemo(() => {
    const domainCounts = {};
    const domainTickets = {}; // Store tickets per domain for analysis

    tickets.forEach((ticket) => {
      const domain = ticket.itilcategory_label || "Uncategorized";
      domainCounts[domain] = (domainCounts[domain] || 0) + 1;
      if (!domainTickets[domain]) {
        domainTickets[domain] = [];
      }
      domainTickets[domain].push(ticket);
    });

    const data = Object.entries(domainCounts)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 10); // Top 10 domains

    return { data, domainTickets };
  }, [tickets]);

  // Domain insights
  const domainInsights = useMemo(() => {
    const total = tickets.length;
    const domainData = ticketsByDomain.data;
    const domainTickets = ticketsByDomain.domainTickets;

    if (domainData.length === 0 || total === 0) {
      return {
        topDomain: null,
        topDomainPercentage: 0,
        top3Percentage: 0,
        avgPerDomain: 0,
        domainCount: 0,
        top3Domains: [],
      };
    }

    const topDomain = domainData[0];
    const topDomainPercentage = ((topDomain.value / total) * 100).toFixed(1);
    const top3Percentage = (
      (domainData.slice(0, 3).reduce((sum, d) => sum + d.value, 0) / total) *
      100
    ).toFixed(1);
    const avgPerDomain = (total / domainData.length).toFixed(1);

    // Calculate resolution rates for top 3 domains
    const top3Domains = domainData.slice(0, 3).map((domain) => {
      const domainTicketList = domainTickets[domain.name] || [];
      const resolved = domainTicketList.filter((t) => {
        const status = (t.status_label || t.status || "").toLowerCase();
        return status.includes("solved") || status.includes("closed");
      }).length;
      const percentage =
        domainTicketList.length > 0
          ? ((resolved / domainTicketList.length) * 100).toFixed(0)
          : 0;
      const domainPercentage = ((domain.value / total) * 100).toFixed(1);
      return {
        ...domain,
        percentage: domainPercentage,
        resolved,
        resolutionRate: percentage,
      };
    });

    return {
      topDomain: topDomain.name,
      topDomainPercentage,
      top3Percentage,
      avgPerDomain,
      domainCount: domainData.length,
      top3Domains,
    };
  }, [ticketsByDomain, tickets.length]);

  const lineChartConfig = {
    count: {
      label: "Tickets",
      color: "var(--color-chart-1)",
    },
  };

  const barChartConfig = {
    value: {
      label: "Tickets",
      color: "var(--color-chart-2)",
    },
  };

  // Create chart config for pie chart with domain names
  const pieChartConfig = useMemo(() => {
    const config = {};
    ticketsByDomain.data.forEach((entry, index) => {
      config[entry.name] = {
        label: entry.name,
        color: COLORS[index % COLORS.length],
      };
    });
    return config;
  }, [ticketsByDomain]);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold mb-2">Ticket Volume Analytics</h2>
        <p className="text-muted-foreground">
          Track workload and demand trends over time
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Line Chart: Tickets Over Time */}
        <Card className="flex flex-col">
          <CardHeader className="shrink-0">
            <div className="flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-primary" />
              <CardTitle>Tickets Per Day</CardTitle>
            </div>
            <CardDescription>
              Daily ticket creation trend over the last 30 days
            </CardDescription>
          </CardHeader>
          <CardContent className="p-4">
            <ChartContainer config={lineChartConfig} className="h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={ticketsOverTime}
                  margin={{ top: 20, right: 20, left: 20, bottom: 20 }}
                >
                  <defs>
                    <linearGradient
                      id="fillTickets"
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="1"
                    >
                      <stop
                        offset="5%"
                        stopColor="var(--color-chart-1)"
                        stopOpacity={0.8}
                      />
                      <stop
                        offset="95%"
                        stopColor="var(--color-chart-1)"
                        stopOpacity={0.1}
                      />
                    </linearGradient>
                  </defs>
                  <CartesianGrid vertical={false} />
                  <XAxis
                    dataKey="date"
                    tickLine={false}
                    axisLine={false}
                    tickMargin={8}
                    minTickGap={32}
                  />
                  <YAxis tickLine={false} axisLine={false} tickMargin={8} />
                  <ChartTooltip
                    cursor={false}
                    content={<ChartTooltipContent indicator="dot" />}
                  />
                  <Area
                    type="natural"
                    dataKey="count"
                    stroke="var(--color-chart-1)"
                    fill="url(#fillTickets)"
                    strokeWidth={2}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </ChartContainer>
          </CardContent>
        </Card>

        {/* Bar Chart: Tickets by Source */}
        <Card className="flex flex-col">
          <CardHeader className="shrink-0 relative">
            <div className="flex items-center justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <BarChart3 className="w-5 h-5 text-primary" />
                  <CardTitle>Tickets by Source</CardTitle>
                </div>
                <CardDescription>
                  Distribution of tickets across different platforms
                </CardDescription>
              </div>
              <div className="flex flex-col items-end gap-2 text-xs text-muted-foreground">
                <div className="flex items-center gap-2 min-w-fit">
                  <div className="h-3 w-3 shrink-0 rounded-sm bg-primary/20 border border-primary/40"></div>
                  <span className="whitespace-nowrap">Ticket Source</span>
                </div>
                <div className="flex items-center gap-2 min-w-fit">
                  <div className="h-3 w-3 shrink-0 rounded-sm bg-primary/20 border border-primary/40"></div>
                  <span className="whitespace-nowrap">Number of Tickets</span>
                </div>
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-4">
            <ChartContainer
              config={barChartConfig}
              className="h-[350px] w-full"
            >
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={ticketsBySource}
                  margin={{
                    top: 20,
                    right: 40,
                    left: 40,
                    bottom: 20,
                  }}
                >
                  <CartesianGrid vertical={false} />
                  <XAxis
                    dataKey="name"
                    tickLine={false}
                    axisLine={false}
                    tickMargin={8}
                    tick={{ fontSize: 11 }}
                  />
                  <YAxis tickLine={false} axisLine={false} tickMargin={8} />
                  <ChartTooltip
                    cursor={false}
                    content={
                      <ChartTooltipContent indicator="dot" nameKey="source" />
                    }
                  />
                  <Bar
                    dataKey="value"
                    fill="var(--color-chart-2)"
                    radius={[8, 8, 0, 0]}
                    barSize={40}
                  />
                </BarChart>
              </ResponsiveContainer>
            </ChartContainer>
          </CardContent>
        </Card>

        {/* Pie Chart: Tickets by Domain */}
        <Card className="flex flex-col">
          <CardHeader className="shrink-0">
            <div className="flex items-center gap-2">
              <PieChartIcon className="w-5 h-5 text-primary" />
              <CardTitle>Tickets by Domain</CardTitle>
            </div>
            <CardDescription>
              Distribution of tickets across different categories/domains
            </CardDescription>
          </CardHeader>
          <CardContent className="p-4">
            <div className="space-y-3">
              {/* Key Metrics */}
              <div className="grid grid-cols-3 gap-2 shrink-0">
                <div className="p-2 border rounded-lg text-center">
                  <div className="text-xl font-bold">
                    {ticketsByDomain.data.length}
                  </div>
                  <div className="text-xs text-muted-foreground mt-0.5">
                    Domains
                  </div>
                </div>
                <div className="p-2 border rounded-lg text-center">
                  <div className="text-xl font-bold flex items-center justify-center gap-1">
                    <Target className="w-3 h-3 text-primary" />
                    {domainInsights.topDomainPercentage}%
                  </div>
                  <div
                    className="text-xs text-muted-foreground mt-0.5 truncate"
                    title={domainInsights.topDomain}
                  >
                    Top Domain
                  </div>
                </div>
                <div className="p-2 border rounded-lg text-center">
                  <div className="text-xl font-bold">
                    {domainInsights.top3Percentage}%
                  </div>
                  <div className="text-xs text-muted-foreground mt-0.5">
                    Top 3 Share
                  </div>
                </div>
              </div>

              {/* Pie Chart */}
              <div>
                <ChartContainer config={pieChartConfig} className="h-[280px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart
                      margin={{ top: 10, right: 10, bottom: 10, left: 10 }}
                    >
                      <Pie
                        data={ticketsByDomain.data}
                        cx="50%"
                        cy="45%"
                        labelLine={false}
                        label={false}
                        outerRadius={70}
                        fill="#8884d8"
                        dataKey="value"
                        nameKey="name"
                      >
                        {ticketsByDomain.data.map((entry, index) => (
                          <Cell
                            key={`cell-${index}`}
                            fill={COLORS[index % COLORS.length]}
                          />
                        ))}
                      </Pie>
                      <ChartTooltip
                        cursor={false}
                        content={<ChartTooltipContent hideLabel />}
                      />
                      <ChartLegend
                        verticalAlign="bottom"
                        height={100}
                        content={({ payload }) => {
                          if (!payload || !payload.length) return null;
                          const filteredPayload = payload.filter(
                            (item) => item.type !== "none"
                          );
                          return (
                            <div className="grid grid-cols-3 gap-x-2 gap-y-1.5 pt-2 px-2">
                              {filteredPayload.map((item, index) => {
                                const entry = ticketsByDomain.data[index];
                                return (
                                  <div
                                    key={item.value || index}
                                    className="flex items-center gap-1 text-xs"
                                  >
                                    <div
                                      className="h-2 w-2 shrink-0 rounded-[2px]"
                                      style={{
                                        backgroundColor: item.color,
                                      }}
                                    />
                                    <span className="truncate text-[10px]">
                                      {entry?.name ||
                                        item.value ||
                                        `Item ${index + 1}`}
                                    </span>
                                  </div>
                                );
                              })}
                            </div>
                          );
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </ChartContainer>
              </div>

              {/* Top 3 Domains Breakdown */}
              {domainInsights.top3Domains.length > 0 && (
                <div className="space-y-2 pt-2 border-t shrink-0">
                  <p className="text-xs font-semibold text-muted-foreground">
                    Top 3 Domains
                  </p>
                  <div className="space-y-1.5">
                    {domainInsights.top3Domains.map((domain, idx) => (
                      <div
                        key={domain.name}
                        className="flex items-center justify-between p-2 border rounded-lg bg-muted/30"
                      >
                        <div className="flex items-center gap-2 flex-1 min-w-0">
                          <div
                            className="h-3 w-3 shrink-0 rounded-sm"
                            style={{
                              backgroundColor: COLORS[idx],
                            }}
                          />
                          <span className="text-xs font-medium truncate">
                            {domain.name}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className="text-xs text-muted-foreground">
                            {domain.percentage}%
                          </span>
                          <span className="text-xs font-semibold">
                            {domain.value}
                          </span>
                          {domain.resolutionRate !== undefined && (
                            <span className="text-xs text-muted-foreground">
                              ({domain.resolutionRate}% resolved)
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Summary Card */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-primary" />
              <CardTitle>Volume Summary</CardTitle>
            </div>
            <CardDescription>Key metrics for ticket volume</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4 h-[300px] flex flex-col justify-center">
              <div className="p-4 bg-primary/10 rounded-lg">
                <div className="text-sm text-muted-foreground mb-1">
                  Total Tickets
                </div>
                <div className="text-3xl font-bold">{tickets.length}</div>
              </div>
              <div className="p-4 bg-primary/10 rounded-lg">
                <div className="text-sm text-muted-foreground mb-1">
                  Average Per Day
                </div>
                <div className="text-3xl font-bold">
                  {ticketsOverTime.length > 0
                    ? Math.round(
                        ticketsOverTime.reduce(
                          (sum, day) => sum + day.count,
                          0
                        ) / ticketsOverTime.length
                      )
                    : 0}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
