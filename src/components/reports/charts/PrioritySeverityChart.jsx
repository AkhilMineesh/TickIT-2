"use client";

import React, { useMemo } from "react";
import {
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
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
import { AlertCircle, TrendingUp } from "lucide-react";

const PRIORITY_COLORS = {
  "Very High": "#dc2626", // red-600
  High: "#ea580c", // orange-600
  Medium: "#eab308", // yellow-600
  Low: "#84cc16", // lime-500
  "Very Low": "#22c55e", // green-500
};

export function PrioritySeverityChart({ tickets = [] }) {
  // Priority distribution
  const priorityDistribution = useMemo(() => {
    const counts = {};

    tickets.forEach((ticket) => {
      const priority = ticket.priority_label || "Medium";
      counts[priority] = (counts[priority] || 0) + 1;
    });

    return Object.entries(counts)
      .map(([name, value]) => ({
        name,
        value,
        color: PRIORITY_COLORS[name] || PRIORITY_COLORS["Medium"],
      }))
      .sort((a, b) => {
        const order = ["Very High", "High", "Medium", "Low", "Very Low"];
        return order.indexOf(a.name) - order.indexOf(b.name);
      });
  }, [tickets]);

  // Critical tickets count (Very High + High)
  const criticalCount = useMemo(() => {
    return tickets.filter((ticket) => {
      const priority = ticket.priority_label || "";
      return priority === "Very High" || priority === "High";
    }).length;
  }, [tickets]);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold mb-2">
          Priority & Severity Insights
        </h2>
        <p className="text-muted-foreground">
          Understand ticket priority distribution and identify high-risk areas
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Pie Chart: Priority Distribution */}
        <Card className="flex flex-col">
          <CardHeader className="shrink-0">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-5 h-5 text-primary" />
              <CardTitle>Priority Distribution</CardTitle>
            </div>
            <CardDescription>
              Breakdown of tickets by priority level
            </CardDescription>
          </CardHeader>
          <CardContent className="p-4">
            <ChartContainer
              config={{
                value: { label: "Tickets", color: "var(--color-chart-1)" },
              }}
              className="h-[300px]"
            >
              <ResponsiveContainer width="100%" height="100%">
                <PieChart margin={{ top: 10, right: 10, bottom: 10, left: 10 }}>
                  <Pie
                    data={priorityDistribution}
                    cx="50%"
                    cy="45%"
                    labelLine={true}
                    label={({ name, percent }) =>
                      `${name}: ${(percent * 100).toFixed(0)}%`
                    }
                    outerRadius={90}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {priorityDistribution.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    content={({ active, payload }) => {
                      if (active && payload && payload.length) {
                        return (
                          <div className="rounded-lg border bg-background p-2 shadow-sm">
                            <div className="font-medium">
                              {payload[0].payload.name}
                            </div>
                            <div className="text-sm text-muted-foreground">
                              {payload[0].value} tickets (
                              {(
                                (payload[0].value / tickets.length) *
                                100
                              ).toFixed(1)}
                              %)
                            </div>
                          </div>
                        );
                      }
                      return null;
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </ChartContainer>
          </CardContent>
        </Card>

        {/* Bar Chart: Priority Breakdown */}
        <Card className="flex flex-col">
          <CardHeader className="shrink-0 relative">
            <div className="flex items-center justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <TrendingUp className="w-5 h-5 text-primary" />
                  <CardTitle>Priority Breakdown</CardTitle>
                </div>
                <CardDescription>
                  Count of tickets by priority level
                </CardDescription>
              </div>
              <div className="flex flex-col items-end gap-2 text-xs text-muted-foreground">
                <div className="flex items-center gap-2 min-w-fit">
                  <div className="h-3 w-3 shrink-0 rounded-sm bg-primary/20 border border-primary/40"></div>
                  <span className="whitespace-nowrap">Priority Level</span>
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
              config={{
                value: { label: "Tickets", color: "var(--color-chart-2)" },
              }}
              className="h-[350px] w-full"
            >
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={priorityDistribution}
                  margin={{ top: 20, right: 40, left: 40, bottom: 100 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                  <XAxis
                    dataKey="name"
                    stroke="var(--muted-foreground)"
                    tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
                    angle={-45}
                    textAnchor="end"
                    height={100}
                    interval={0}
                  />
                  <YAxis
                    stroke="var(--muted-foreground)"
                    tick={{ fill: "var(--muted-foreground)" }}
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
                              {payload[0].value} tickets
                            </div>
                          </div>
                        );
                      }
                      return null;
                    }}
                  />
                  <Bar dataKey="value" radius={[8, 8, 0, 0]} barSize={40}>
                    {priorityDistribution.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </ChartContainer>
          </CardContent>
        </Card>

        {/* Critical Tickets Count */}
        <Card className="flex flex-col">
          <CardHeader className="shrink-0">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-5 h-5 text-primary" />
              <CardTitle>Critical Tickets</CardTitle>
            </div>
            <CardDescription>
              High priority tickets requiring attention
            </CardDescription>
          </CardHeader>
          <CardContent className="p-4">
            <div className="h-[280px] flex items-center justify-center">
              <div className="p-6 bg-red-50 dark:bg-red-950/20 rounded-lg border border-red-200 dark:border-red-900 w-full">
                <div className="text-sm text-muted-foreground mb-2 text-center">
                  Critical Tickets
                </div>
                <div className="text-5xl font-bold text-red-600 dark:text-red-400 text-center">
                  {criticalCount}
                </div>
                <div className="text-xs text-muted-foreground mt-2 text-center">
                  Very High + High Priority
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Priority Summary */}
        <Card className="flex flex-col">
          <CardHeader className="shrink-0">
            <CardTitle>Priority Summary</CardTitle>
            <CardDescription>Overview of priority distribution</CardDescription>
          </CardHeader>
          <CardContent className="p-4">
            <div className="space-y-2">
              {priorityDistribution.map((priority) => (
                <div
                  key={priority.name}
                  className="flex items-center justify-between p-2.5 border rounded-lg hover:bg-muted/50 transition-colors"
                >
                  <div className="flex items-center gap-2.5">
                    <div
                      className="w-3 h-3 rounded-full shrink-0"
                      style={{ backgroundColor: priority.color }}
                    />
                    <span className="font-medium text-sm">{priority.name}</span>
                  </div>
                  <span className="text-base font-bold">{priority.value}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
