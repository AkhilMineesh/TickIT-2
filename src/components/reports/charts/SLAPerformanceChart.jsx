"use client";

import React, { useMemo } from "react";
import {
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  RadialBar,
  RadialBarChart,
  PolarGrid,
  PolarRadiusAxis,
  Label,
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
} from "@/components/ui/chart";

// ChartConfig type definition
const chartConfig = {
  compliance: {
    label: "SLA Compliance",
  },
};
import { Progress } from "@/components/ui/progress";
import { Gauge, Target, AlertTriangle, CheckCircle2 } from "lucide-react";

const COLORS = {
  met: "hsl(var(--chart-1))", // green
  breached: "hsl(var(--destructive))", // red
  pending: "hsl(var(--chart-3))", // amber
};

export function SLAPerformanceChart({ tickets = [], slaTracking = [] }) {
  // Create SLA tracking map
  const slaMap = useMemo(() => {
    const map = {};
    slaTracking.forEach((sla) => {
      map[sla.ticket_id] = sla;
    });
    return map;
  }, [slaTracking]);

  // Calculate SLA metrics
  const slaMetrics = useMemo(() => {
    let totalWithSLA = 0;
    let responseMet = 0;
    let responseBreached = 0;
    let resolutionMet = 0;
    let resolutionBreached = 0;

    slaTracking.forEach((sla) => {
      totalWithSLA++;

      if (sla.response_status === "met") responseMet++;
      if (sla.response_status === "breached") responseBreached++;

      if (sla.resolution_status === "met") resolutionMet++;
      if (sla.resolution_status === "breached") resolutionBreached++;
    });

    const responseMetPercent =
      totalWithSLA > 0 ? (responseMet / totalWithSLA) * 100 : 0;
    const responseBreachedPercent =
      totalWithSLA > 0 ? (responseBreached / totalWithSLA) * 100 : 0;
    const resolutionMetPercent =
      totalWithSLA > 0 ? (resolutionMet / totalWithSLA) * 100 : 0;
    const resolutionBreachedPercent =
      totalWithSLA > 0 ? (resolutionBreached / totalWithSLA) * 100 : 0;

    return {
      totalWithSLA,
      responseMet,
      responseBreached,
      resolutionMet,
      resolutionBreached,
      responseMetPercent: responseMetPercent.toFixed(1),
      responseBreachedPercent: responseBreachedPercent.toFixed(1),
      resolutionMetPercent: resolutionMetPercent.toFixed(1),
      resolutionBreachedPercent: resolutionBreachedPercent.toFixed(1),
    };
  }, [slaTracking]);

  // Time taken vs SLA allowed (for resolved tickets)
  const timeComparison = useMemo(() => {
    const comparisons = [];

    slaTracking.forEach((sla) => {
      const ticket = tickets.find((t) => t.id === sla.ticket_id);
      if (!ticket || !sla.resolved_at) return;

      const created = new Date(ticket.created_at);
      const resolved = new Date(sla.resolved_at);
      const actualTimeMinutes = (resolved - created) / (1000 * 60);
      const allowedTimeMinutes = sla.resolution_deadline
        ? (new Date(sla.resolution_deadline) - created) / (1000 * 60)
        : null;

      if (allowedTimeMinutes) {
        comparisons.push({
          ticketId: ticket.id,
          actualHours: (actualTimeMinutes / 60).toFixed(1),
          allowedHours: (allowedTimeMinutes / 60).toFixed(1),
          status: sla.resolution_status,
        });
      }
    });

    // Group by status and calculate averages
    const grouped = {
      met: [],
      breached: [],
    };

    comparisons.forEach((comp) => {
      if (comp.status === "met") {
        grouped.met.push(parseFloat(comp.actualHours));
      } else if (comp.status === "breached") {
        grouped.breached.push(parseFloat(comp.actualHours));
      }
    });

    const avgMet =
      grouped.met.length > 0
        ? grouped.met.reduce((a, b) => a + b, 0) / grouped.met.length
        : 0;
    const avgBreached =
      grouped.breached.length > 0
        ? grouped.breached.reduce((a, b) => a + b, 0) / grouped.breached.length
        : 0;

    return [
      {
        status: "SLA Met",
        avgHours: avgMet.toFixed(1),
        count: grouped.met.length,
      },
      {
        status: "SLA Breached",
        avgHours: avgBreached.toFixed(1),
        count: grouped.breached.length,
      },
    ];
  }, [tickets, slaTracking]);

  const pieData = [
    {
      name: "Response SLA Met",
      value: slaMetrics.responseMet,
      color: COLORS.met,
    },
    {
      name: "Response SLA Breached",
      value: slaMetrics.responseBreached,
      color: COLORS.breached,
    },
    {
      name: "Resolution SLA Met",
      value: slaMetrics.resolutionMet,
      color: COLORS.met,
    },
    {
      name: "Resolution SLA Breached",
      value: slaMetrics.resolutionBreached,
      color: COLORS.breached,
    },
  ];

  const overallSLACompliance =
    slaMetrics.totalWithSLA > 0
      ? ((slaMetrics.responseMet + slaMetrics.resolutionMet) /
          (slaMetrics.totalWithSLA * 2)) *
        100
      : 0;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold mb-2">
          SLA Performance Visualization
        </h2>
        <p className="text-muted-foreground">
          Track SLA compliance rates and performance metrics
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Combined SLA Compliance - Compact */}
        <Card className="flex flex-col">
          <CardHeader className="shrink-0">
            <div className="flex items-center gap-2">
              <Target className="w-5 h-5 text-primary" />
              <CardTitle>Overall SLA Compliance</CardTitle>
            </div>
            <CardDescription>Percentage of SLA targets met</CardDescription>
          </CardHeader>
          <CardContent className="p-4">
            <div className="space-y-6">
              {/* Overall Compliance Percentage */}
              <div className="flex items-center justify-center py-4">
                <div className="text-center">
                  <div
                    className={`text-5xl font-bold mb-2 ${
                      overallSLACompliance >= 90
                        ? "text-green-600 dark:text-green-400"
                        : overallSLACompliance >= 70
                        ? "text-amber-600 dark:text-amber-400"
                        : "text-red-600 dark:text-red-400"
                    }`}
                  >
                    {overallSLACompliance.toFixed(1)}%
                  </div>
                  <div className="text-sm text-muted-foreground">
                    Compliance Rate
                  </div>
                </div>
              </div>

              {/* Met vs Breached */}
              <div className="flex items-center justify-center gap-6 text-sm">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-green-500" />
                  <span>
                    Met: {slaMetrics.responseMet + slaMetrics.resolutionMet}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-red-500" />
                  <span>
                    Breached:{" "}
                    {slaMetrics.responseBreached +
                      slaMetrics.resolutionBreached}
                  </span>
                </div>
              </div>

              {/* Response & Resolution Breakdown */}
              <div className="space-y-4 pt-4 border-t">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium">Response SLA</span>
                    <span className="text-sm text-muted-foreground">
                      {slaMetrics.responseMetPercent}% met
                    </span>
                  </div>
                  <Progress
                    value={parseFloat(slaMetrics.responseMetPercent)}
                    className="h-2"
                  />
                  <div className="flex gap-4 mt-2 text-xs text-muted-foreground">
                    <span>Met: {slaMetrics.responseMet}</span>
                    <span>Breached: {slaMetrics.responseBreached}</span>
                  </div>
                </div>
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium">Resolution SLA</span>
                    <span className="text-sm text-muted-foreground">
                      {slaMetrics.resolutionMetPercent}% met
                    </span>
                  </div>
                  <Progress
                    value={parseFloat(slaMetrics.resolutionMetPercent)}
                    className="h-2"
                  />
                  <div className="flex gap-4 mt-2 text-xs text-muted-foreground">
                    <span>Met: {slaMetrics.resolutionMet}</span>
                    <span>Breached: {slaMetrics.resolutionBreached}</span>
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Bar Chart: Average Time Comparison */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <AlertTriangle className="w-5 h-5 text-primary" />
                  <CardTitle>
                    Average Resolution Time: SLA Met vs Breached
                  </CardTitle>
                </div>
                <CardDescription>
                  Comparison of average resolution times
                </CardDescription>
              </div>
              <div className="flex flex-col items-end gap-2 text-xs text-muted-foreground">
                <div className="flex items-center gap-2 min-w-fit">
                  <div className="h-3 w-3 shrink-0 rounded-sm bg-primary/20 border border-primary/40"></div>
                  <span className="whitespace-nowrap">SLA Status</span>
                </div>
                <div className="flex items-center gap-2 min-w-fit">
                  <div className="h-3 w-3 shrink-0 rounded-sm bg-primary/20 border border-primary/40"></div>
                  <span className="whitespace-nowrap">Average Hours</span>
                </div>
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-4">
            <ChartContainer
              config={{
                value: { label: "Hours", color: "var(--color-chart-1)" },
              }}
              className="h-[350px] w-full"
            >
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={timeComparison}
                  margin={{ top: 20, right: 40, left: 40, bottom: 20 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                  <XAxis
                    dataKey="status"
                    stroke="var(--muted-foreground)"
                    tick={{ fill: "var(--muted-foreground)" }}
                  />
                  <YAxis
                    stroke="var(--muted-foreground)"
                    tick={{ fill: "var(--muted-foreground)" }}
                  />
                  <ChartTooltip
                    cursor={false}
                    content={<ChartTooltipContent indicator="dot" />}
                  />
                  <Bar
                    dataKey="avgHours"
                    fill="var(--color-chart-1)"
                    radius={[8, 8, 0, 0]}
                    barSize={40}
                  />
                </BarChart>
              </ResponsiveContainer>
            </ChartContainer>
          </CardContent>
        </Card>

        {/* SLA Metrics Summary */}
        <Card className="flex flex-col">
          <CardHeader className="shrink-0">
            <CardTitle>SLA Metrics Summary</CardTitle>
            <CardDescription>Key performance indicators</CardDescription>
          </CardHeader>
          <CardContent className="p-4">
            <div className="space-y-4">
              <div className="p-4 bg-primary/10 rounded-lg">
                <div className="text-sm text-muted-foreground mb-1">
                  Total Tickets with SLA
                </div>
                <div className="text-3xl font-bold">
                  {slaMetrics.totalWithSLA}
                </div>
              </div>
              <div className="p-4 bg-green-50 dark:bg-green-950/20 rounded-lg border border-green-200 dark:border-green-900">
                <div className="text-sm text-muted-foreground mb-1">
                  Total SLA Met
                </div>
                <div className="text-3xl font-bold text-green-600 dark:text-green-400">
                  {slaMetrics.responseMet + slaMetrics.resolutionMet}
                </div>
              </div>
              <div className="p-4 bg-red-50 dark:bg-red-950/20 rounded-lg border border-red-200 dark:border-red-900">
                <div className="text-sm text-muted-foreground mb-1">
                  Total SLA Breached
                </div>
                <div className="text-3xl font-bold text-red-600 dark:text-red-400">
                  {slaMetrics.responseBreached + slaMetrics.resolutionBreached}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
