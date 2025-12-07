"use client";

import React, { useMemo } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from "recharts";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { ChartContainer } from "@/components/ui/chart";
import { Users, Award, AlertTriangle, CheckCircle2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";

export function TeamPerformanceChart({
  tickets = [],
  users = [],
  groups = [],
  slaTracking = [],
}) {
  // Create user map
  const userMap = useMemo(() => {
    const map = {};
    users.forEach((user) => {
      map[user.user_id] = user;
    });
    return map;
  }, [users]);

  // Create SLA tracking map
  const slaMap = useMemo(() => {
    const map = {};
    slaTracking.forEach((sla) => {
      map[sla.ticket_id] = sla;
    });
    return map;
  }, [slaTracking]);

  // Team member performance
  const teamPerformance = useMemo(() => {
    const memberStats = {};

    tickets.forEach((ticket) => {
      const assigneeId = ticket._users_id_assign;
      if (!assigneeId) return;

      const assigneeIdStr = String(assigneeId);

      if (!memberStats[assigneeIdStr]) {
        memberStats[assigneeIdStr] = {
          userId: assigneeIdStr,
          name:
            userMap[assigneeIdStr]?.full_name ||
            userMap[assigneeIdStr]?.email ||
            "Unknown",
          ticketsClosed: 0,
          slaBreaches: 0,
        };
      }

      // Count closed tickets
      const status = ticket.status_label?.toLowerCase() || "";
      if (status === "solved" || status === "closed") {
        memberStats[assigneeIdStr].ticketsClosed++;
      }

      // Count SLA breaches
      const sla = slaMap[ticket.id];
      if (sla) {
        if (
          sla.response_status === "breached" ||
          sla.resolution_status === "breached"
        ) {
          memberStats[assigneeIdStr].slaBreaches++;
        }
      }
    });

    return Object.values(memberStats)
      .filter((member) => member.ticketsClosed > 0) // Only show members with closed tickets
      .sort((a, b) => b.ticketsClosed - a.ticketsClosed)
      .slice(0, 10); // Top 10 performers
  }, [tickets, userMap, slaMap]);

  const chartConfig = {
    ticketsClosed: {
      label: "Tickets Closed",
      color: "var(--color-chart-1)",
    },
    slaBreaches: {
      label: "SLA Breaches",
      color: "var(--color-destructive)",
    },
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold mb-2">
          Support Team Performance Stats
        </h2>
        <p className="text-muted-foreground">
          Track individual team member performance and SLA compliance
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Leaderboard */}
        <Card className="flex flex-col">
          <CardHeader className="shrink-0 relative">
            <div className="flex items-center justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <Award className="w-5 h-5 text-primary" />
                  <CardTitle>Team Leaderboard</CardTitle>
                </div>
                <CardDescription>
                  Top performers by tickets closed
                </CardDescription>
              </div>
              <div className="flex flex-col items-end gap-2 text-xs text-muted-foreground">
                <div className="flex items-center gap-2 min-w-fit">
                  <div className="h-3 w-3 shrink-0 rounded-sm bg-primary/20 border border-primary/40"></div>
                  <span className="whitespace-nowrap">
                    Number of Tickets Closed
                  </span>
                </div>
                <div className="flex items-center gap-2 min-w-fit">
                  <div className="h-3 w-3 shrink-0 rounded-sm bg-primary/20 border border-primary/40"></div>
                  <span className="whitespace-nowrap">Team Member</span>
                </div>
              </div>
            </div>
          </CardHeader>
          <CardContent className="flex-1 flex flex-col min-h-0 p-4">
            <ChartContainer
              config={chartConfig}
              className="flex-1 min-h-0 w-full"
            >
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={teamPerformance}
                  layout="vertical"
                  margin={{ top: 20, right: 50, left: 70, bottom: 20 }}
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
                    width={70}
                  />
                  <Tooltip
                    content={({ active, payload }) => {
                      if (active && payload && payload.length) {
                        const data = payload[0].payload;
                        return (
                          <div className="rounded-lg border bg-background p-2 shadow-sm">
                            <div className="font-medium">{data.name}</div>
                            <div className="text-sm text-muted-foreground">
                              Tickets Closed: {data.ticketsClosed}
                            </div>
                            <div className="text-sm text-muted-foreground">
                              SLA Breaches: {data.slaBreaches}
                            </div>
                          </div>
                        );
                      }
                      return null;
                    }}
                  />
                  <Bar
                    dataKey="ticketsClosed"
                    fill="var(--color-chart-1)"
                    radius={[0, 8, 8, 0]}
                    barSize={40}
                  />
                </BarChart>
              </ResponsiveContainer>
            </ChartContainer>
          </CardContent>
        </Card>

        {/* SLA Breach Count */}
        <Card className="flex flex-col">
          <CardHeader className="shrink-0">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-primary" />
              <CardTitle>SLA Breach Count</CardTitle>
            </div>
            <CardDescription>
              Track SLA violations per team member
            </CardDescription>
          </CardHeader>
          <CardContent className="p-4">
            <div className="space-y-3 h-[300px] overflow-y-auto">
              {teamPerformance
                .filter((member) => member.slaBreaches > 0)
                .sort((a, b) => b.slaBreaches - a.slaBreaches)
                .slice(0, 10)
                .map((member, index) => (
                  <div
                    key={member.userId}
                    className="flex items-center justify-between p-3 border rounded-lg"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-sm font-semibold text-primary">
                        {index + 1}
                      </div>
                      <div>
                        <div className="font-medium">{member.name}</div>
                        <div className="text-xs text-muted-foreground">
                          {member.ticketsClosed} tickets closed
                        </div>
                      </div>
                    </div>
                    <Badge variant="destructive">
                      {member.slaBreaches} breach
                      {member.slaBreaches !== 1 ? "es" : ""}
                    </Badge>
                  </div>
                ))}
              {teamPerformance.filter((member) => member.slaBreaches > 0)
                .length === 0 && (
                <div className="text-center py-8 text-muted-foreground">
                  <CheckCircle2 className="w-12 h-12 mx-auto mb-2 text-green-500" />
                  <p>No SLA breaches recorded!</p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Top Performers Summary */}
        <Card className="flex flex-col">
          <CardHeader className="shrink-0">
            <CardTitle>Top Performers Summary</CardTitle>
            <CardDescription>
              Overview of team performance metrics
            </CardDescription>
          </CardHeader>
          <CardContent className="flex-1 flex flex-col min-h-0 p-4">
            <div className="space-y-4 h-[280px] flex flex-col justify-center">
              <div className="p-4 bg-primary/10 rounded-lg">
                <div className="text-sm text-muted-foreground mb-1">
                  Total Team Members
                </div>
                <div className="text-3xl font-bold">
                  {teamPerformance.length}
                </div>
              </div>
              <div className="p-4 bg-green-50 dark:bg-green-950/20 rounded-lg border border-green-200 dark:border-green-900">
                <div className="text-sm text-muted-foreground mb-1">
                  Total Tickets Closed
                </div>
                <div className="text-3xl font-bold text-green-600 dark:text-green-400">
                  {teamPerformance.reduce((sum, m) => sum + m.ticketsClosed, 0)}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Performance Stats */}
        <Card className="flex flex-col">
          <CardHeader className="shrink-0">
            <CardTitle>Performance Statistics</CardTitle>
            <CardDescription>Key performance indicators</CardDescription>
          </CardHeader>
          <CardContent className="p-4">
            <div className="space-y-3 h-[300px] overflow-y-auto">
              {teamPerformance.slice(0, 5).map((member, index) => (
                <div
                  key={member.userId}
                  className="flex items-center justify-between p-3 border rounded-lg"
                >
                  <div className="flex items-center gap-3">
                    <Users className="w-5 h-5 text-primary" />
                    <div>
                      <div className="font-medium">{member.name}</div>
                      <div className="text-xs text-muted-foreground">
                        {member.ticketsClosed} closed
                      </div>
                    </div>
                  </div>
                  <Badge variant="outline">#{index + 1}</Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
