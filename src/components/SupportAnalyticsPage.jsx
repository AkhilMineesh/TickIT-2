"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import { useRouter, usePathname } from "next/navigation";
import {
  BarChart3,
  RefreshCw,
  TrendingUp,
  CheckCircle2,
  Clock,
  Ticket,
  Loader2,
  CheckCircle,
} from "lucide-react";
import { motion } from "framer-motion";
import { supabase } from "@/lib/supabaseClient";
import { getUser } from "@/lib/auth";
import NotificationBell from "./NotificationBell";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "./ui/card";
import { Button } from "./ui/button";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "./ui/chart";
import { MagicCard } from "./ui/magic-card";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Pie,
  PieChart,
  Cell,
  XAxis,
  YAxis,
  Line,
  LineChart,
  ComposedChart,
  RadialBar,
  RadialBarChart,
  PolarGrid,
  PolarRadiusAxis,
  Label,
  ResponsiveContainer,
  Legend,
  Treemap,
} from "recharts";

const COLORS = {
  status: {
    1: "hsl(217, 91%, 60%)", // New - Blue
    2: "hsl(38, 92%, 50%)", // Processing - Amber
    4: "hsl(25, 95%, 53%)", // Pending - Orange
    5: "hsl(142, 71%, 45%)", // Solved - Green
    6: "hsl(220, 13%, 46%)", // Closed - Gray
  },
  priority: {
    1: "hsl(210, 40%, 80%)", // Very Low
    2: "hsl(210, 40%, 70%)", // Low
    3: "hsl(38, 92%, 50%)", // Medium
    4: "hsl(25, 95%, 53%)", // High
    5: "hsl(0, 84%, 60%)", // Very High
  },
  source: {
    Chat: "hsl(239, 84%, 67%)", // Modern Indigo/Purple Blue
    Email: "hsl(0, 72%, 51%)", // Rich Red/Coral
    Web: "hsl(142, 76%, 36%)", // Emerald Green
    "GLPI Website": "hsl(271, 81%, 56%)", // Vibrant Purple
    Solman: "hsl(188, 94%, 43%)", // Bright Cyan
    Other: "hsl(215, 16%, 47%)", // Neutral Slate Gray
  },
};

const getStatusLabel = (statusId) => {
  const labels = {
    1: "New",
    2: "Processing",
    4: "Pending",
    5: "Solved",
    6: "Closed",
  };
  return labels[statusId] || "Unknown";
};

const getPriorityLabel = (priorityId) => {
  const priorities = {
    1: "Very Low",
    2: "Low",
    3: "Medium",
    4: "High",
    5: "Very High",
  };
  return priorities[priorityId] || "Medium";
};

const getSourceColor = (sourceName) => {
  // Normalize source name for color matching
  const normalizedName = sourceName?.trim() || "Other";
  
  // Direct match
  if (COLORS.source[normalizedName]) {
    return COLORS.source[normalizedName];
  }
  
  // Try case-insensitive match
  const lowerName = normalizedName.toLowerCase();
  for (const [key, color] of Object.entries(COLORS.source)) {
    if (key.toLowerCase() === lowerName) {
      return color;
    }
  }
  
  // Check for partial matches
  if (lowerName.includes("chat")) return COLORS.source.Chat;
  if (lowerName.includes("email") || lowerName.includes("mail")) return COLORS.source.Email;
  if (lowerName.includes("web") || lowerName.includes("website")) {
    return lowerName.includes("glpi") ? COLORS.source["GLPI Website"] : COLORS.source.Web;
  }
  if (lowerName.includes("solman")) return COLORS.source.Solman;
  
  // Default fallback
  return COLORS.source.Other;
};

export default function SupportAnalyticsPage() {
  const router = useRouter();
  const pathname = usePathname();
  const [user, setUser] = useState(null);
  const [myTickets, setMyTickets] = useState([]);
  const [teamTickets, setTeamTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [mounted, setMounted] = useState(false);
  const [activeStatusIndex, setActiveStatusIndex] = useState(null);

  useEffect(() => {
    setMounted(true);
    const currentUser = getUser();
    setUser(currentUser);
  }, []);

  // Fetch my assigned tickets - same logic as My Tickets page
  const fetchTickets = useCallback(async () => {
    if (!user) return;

    try {
      setLoading(true);

      const userId = user.user_id;
      const userEmail = user.email;
      const username = user.username;

      // Fetch tickets from ticket_details table
      let allTicketDetails = [];
      try {
        const result = await supabase
          .from("ticket_details")
          .select("*")
          .order("created_at", { ascending: false });

        allTicketDetails = result.data || [];
      } catch (err) {
        console.error("Error fetching ticket_details:", err);
      }

      // Filter tickets assigned to this user
      const myAssignedTickets = (allTicketDetails || []).filter((ticket) => {
        const assignedTo = ticket._users_id_assign;
        const assignedToStr = String(assignedTo || "");
        return (
          assignedToStr === String(userId) ||
          assignedToStr === String(userEmail) ||
          assignedToStr === String(username)
        );
      });

      // Fetch Solman tickets
      const { data: allSolmanTickets } = await supabase
        .from("solman_tickets")
        .select("*")
        .order("created_at", { ascending: false });

      // Filter Solman tickets by assigned_to matching current user
      const userGlpiId = user.glpi_id ? String(user.glpi_id) : null;
      const solmanTickets = (allSolmanTickets || []).filter((ticket) => {
        const assignedTo = ticket.assigned_to;
        if (!assignedTo) return false;

        const assignedToStr = String(assignedTo).toLowerCase();
        return (
          assignedToStr === String(userId).toLowerCase() ||
          assignedToStr === String(userEmail).toLowerCase() ||
          assignedToStr === String(username).toLowerCase() ||
          (userGlpiId && assignedToStr === userGlpiId.toLowerCase())
        );
      });

      // Normalize solman tickets
      const normalizedSolmanTickets = (solmanTickets || []).map((ticket) => ({
        ...ticket,
        id: ticket.id,
        name: ticket.title || ticket.name,
        content: ticket.description || ticket.content || ticket.title,
        status_id:
          ticket.status === "New"
            ? 1
            : ticket.status === "Processing"
              ? 2
              : ticket.status === "Pending"
                ? 4
                : ticket.status === "Solved"
                  ? 5
                  : ticket.status === "Closed"
                    ? 6
                    : 1,
        status_label: ticket.status || "New",
        requesttypes_id: 9,
        requesttypes_label: "Solman",
        priority_id:
          ticket.priority === "Very High"
            ? 5
            : ticket.priority === "High"
              ? 4
              : ticket.priority === "Medium"
                ? 3
                : ticket.priority === "Low"
                  ? 2
                  : ticket.priority === "Very Low"
                    ? 1
                    : 3,
        priority_label: ticket.priority || "Medium",
        itilcategory_label: ticket.category || "Uncategorized",
        _users_id_assign: ticket.assigned_to,
        _users_requester_label:
          ticket.requester_name || ticket.requester_email || "Unknown",
      }));

      // Merge both ticket sources for user
      const allTickets = [
        ...(myAssignedTickets || []),
        ...normalizedSolmanTickets,
      ];

      setMyTickets(allTickets);

      // Fetch team-wide tickets if user has team_id
      if (user.team_id || user.group_id) {
        const teamId = user.team_id || user.group_id;
        
        // Fetch team tickets from ticket_details (using _groups_assign_id)
        let teamTicketDetails = [];
        try {
          const teamResult = await supabase
            .from("ticket_details")
            .select("*")
            .eq("_groups_assign_id", teamId)
            .order("created_at", { ascending: false });
          
          teamTicketDetails = teamResult.data || [];
        } catch (err) {
          console.error("Error fetching team ticket_details:", err);
        }

        // Fetch team Solman tickets
        let teamSolmanTickets = [];
        try {
          const { data: teamSolmanData } = await supabase
            .from("solman_tickets")
            .select("*")
            .eq("group_assigned_id", teamId)
            .order("created_at", { ascending: false });
          
          const normalizedTeamSolman = (teamSolmanData || []).map((ticket) => ({
            ...ticket,
            id: ticket.id,
            name: ticket.title || ticket.name,
            content: ticket.description || ticket.content || ticket.title,
            status_id:
              ticket.status === "New"
                ? 1
                : ticket.status === "Processing"
                  ? 2
                  : ticket.status === "Pending"
                    ? 4
                    : ticket.status === "Solved"
                      ? 5
                      : ticket.status === "Closed"
                        ? 6
                        : 1,
            status_label: ticket.status || "New",
            requesttypes_id: 9,
            requesttypes_label: "Solman",
            priority_id:
              ticket.priority === "Very High"
                ? 5
                : ticket.priority === "High"
                  ? 4
                  : ticket.priority === "Medium"
                    ? 3
                    : ticket.priority === "Low"
                      ? 2
                      : ticket.priority === "Very Low"
                        ? 1
                        : 3,
            priority_label: ticket.priority || "Medium",
            itilcategory_label: ticket.category || "Uncategorized",
            _users_id_assign: ticket.assigned_to,
          }));
          
          teamSolmanTickets = normalizedTeamSolman;
        } catch (err) {
          console.error("Error fetching team solman_tickets:", err);
        }

        // Merge team tickets
        const allTeamTickets = [
          ...(teamTicketDetails || []),
          ...teamSolmanTickets,
        ];

        setTeamTickets(allTeamTickets);
      } else {
        // If no team_id, use user's tickets as team tickets (for display purposes)
        setTeamTickets(allTickets);
      }
    } catch (error) {
      console.error("Error fetching tickets:", error);
      setMyTickets([]);
      setTeamTickets([]);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (mounted && user) {
      fetchTickets();
    }
  }, [mounted, user, fetchTickets]);

  // Calculate statistics
  const stats = useMemo(() => {
    const total = myTickets.length;
    const newTickets = myTickets.filter((t) => t.status_id === 1).length;
    const processing = myTickets.filter((t) => t.status_id === 2).length;
    const pending = myTickets.filter((t) => t.status_id === 4).length;
    const solved = myTickets.filter((t) => t.status_id === 5).length;
    const closed = myTickets.filter((t) => t.status_id === 6).length;
    const resolved = solved + closed;
    const openTickets = newTickets + processing + pending;
    const resolutionRate = total > 0 ? ((resolved / total) * 100).toFixed(1) : 0;

    return {
      total,
      newTickets,
      processing,
      pending,
      solved,
      closed,
      resolved,
      openTickets,
      resolutionRate,
    };
  }, [myTickets]);

  // Tickets by status chart data - Only Processing and Resolved
  const statusChartData = useMemo(() => {
    let processingCount = 0;
    let resolvedCount = 0;

    myTickets.forEach((ticket) => {
      const statusId = ticket.status_id;
      if (statusId === 2) {
        // Processing
        processingCount++;
      } else if (statusId === 5 || statusId === 6) {
        // Solved or Closed = Resolved
        resolvedCount++;
      }
    });

    return [
      {
        name: "Processing",
        value: processingCount,
        statusId: 2,
      },
      {
        name: "Resolved",
        value: resolvedCount,
        statusId: 5, // Use 5 as the statusId for color mapping
      },
    ];
  }, [myTickets]);

  // Tickets by priority chart data
  const priorityChartData = useMemo(() => {
    const priorityCounts = {
      1: 0, // Very Low
      2: 0, // Low
      3: 0, // Medium
      4: 0, // High
      5: 0, // Very High
    };

    myTickets.forEach((ticket) => {
      const priorityId = ticket.priority_id || 3;
      if (priorityCounts[priorityId] !== undefined) {
        priorityCounts[priorityId]++;
      }
    });

    return Object.entries(priorityCounts).map(([priorityId, count]) => ({
      name: getPriorityLabel(Number(priorityId)),
      value: count,
      priorityId: Number(priorityId),
    }));
  }, [myTickets]);

  // Tickets by source chart data
  const sourceChartData = useMemo(() => {
    const sourceCounts = {};

    myTickets.forEach((ticket) => {
      let source = "Other";
      
      // Check requesttypes_label first (to preserve "GLPI Website" for requesttypes_id 8)
      if (ticket.requesttypes_label) {
        const label = ticket.requesttypes_label.trim();
        // Map "GLPI Website" to preserve it, otherwise use the label as-is
        if (label === "GLPI Website" || label === "GLPI" || label.toLowerCase() === "glpi website") {
          source = "GLPI";
        } else if (label === "Solman" || label.toLowerCase() === "solman") {
          source = "Solman";
        } else if (label === "Chat" || label.toLowerCase() === "chat") {
          source = "Chat";
        } else if (label === "Email" || label.toLowerCase() === "email") {
          source = "Email";
        } else if (label === "Web" || label.toLowerCase() === "web") {
          source = "Web";
        } else {
          // Use label as-is if it's not a standard one
          source = label;
        }
      } 
      // If no label, fall back to requesttypes_id
      else if (ticket.requesttypes_id !== undefined && ticket.requesttypes_id !== null) {
        switch (Number(ticket.requesttypes_id)) {
          case 2:
            source = "Email";
            break;
          case 7:
            source = "Chat";
            break;
          case 8:
            // requesttypes_id 8 can be either "Web" or "GLPI Website"
            // Default to "Web" if no label is available
            source = "Web";
            break;
          case 9:
            source = "Solman";
            break;
          default:
            source = "Other";
        }
      }
      
      // Normalize source name
      const normalizedSource = source.length > 0 ? source : "Other";
      sourceCounts[normalizedSource] = (sourceCounts[normalizedSource] || 0) + 1;
    });

    return Object.entries(sourceCounts)
      .filter(([name, value]) => value > 0) // Only include sources with tickets
      .map(([name, value]) => ({
        name,
        value,
        fill: getSourceColor(name),
      }));
  }, [myTickets]);

  // Tickets over time chart data (last 7 days)
  const timeSeriesData = useMemo(() => {
    const last7Days = [];
    const today = new Date();

    // Initialize last 7 days with 0 counts
    for (let i = 6; i >= 0; i--) {
      const date = new Date(today);
      date.setDate(date.getDate() - i);
      date.setHours(0, 0, 0, 0);
      last7Days.push({
        date: date.toISOString().split("T")[0],
        created: 0,
        resolved: 0,
      });
    }

    // Count tickets created and resolved per day
    myTickets.forEach((ticket) => {
      if (ticket.created_at) {
        const createdDate = new Date(ticket.created_at);
        createdDate.setHours(0, 0, 0, 0);
        const dateStr = createdDate.toISOString().split("T")[0];

        const dayData = last7Days.find((d) => d.date === dateStr);
        if (dayData) {
          dayData.created++;
        }
      }

      if (ticket.status_id === 5 || ticket.status_id === 6) {
        const resolvedDate = ticket.updated_at
          ? new Date(ticket.updated_at)
          : ticket.created_at
            ? new Date(ticket.created_at)
            : null;

        if (resolvedDate) {
          resolvedDate.setHours(0, 0, 0, 0);
          const dateStr = resolvedDate.toISOString().split("T")[0];

          const dayData = last7Days.find((d) => d.date === dateStr);
          if (dayData) {
            dayData.resolved++;
          }
        }
      }
    });

    return last7Days;
  }, [myTickets]);

  // Priority distribution over time chart data (last 7 days)
  // Shows how many tickets of each priority were created each day
  const priorityDistributionOverTimeData = useMemo(() => {
    const last7Days = [];
    const today = new Date();

    // Initialize last 7 days with 0 counts for each priority
    for (let i = 6; i >= 0; i--) {
      const date = new Date(today);
      date.setDate(date.getDate() - i);
      date.setHours(0, 0, 0, 0);
      last7Days.push({
        date: date.toISOString().split("T")[0],
        "Very Low": 0,
        "Low": 0,
        "Medium": 0,
        "High": 0,
        "Very High": 0,
      });
    }

    // Count tickets by priority created each day
    myTickets.forEach((ticket) => {
      if (!ticket.created_at) return;

      const createdDate = new Date(ticket.created_at);
      createdDate.setHours(0, 0, 0, 0);
      const dateStr = createdDate.toISOString().split("T")[0];

      const dayData = last7Days.find((d) => d.date === dateStr);
      if (dayData) {
        const priorityLabel = getPriorityLabel(ticket.priority_id || 3);
        if (dayData.hasOwnProperty(priorityLabel)) {
          dayData[priorityLabel]++;
        }
      }
    });

    return last7Days;
  }, [myTickets]);

  // Category chart data for treemap
  const categoryChartData = useMemo(() => {
    const categoryCounts = {};

    myTickets.forEach((ticket) => {
      const category = ticket.itilcategory_label || "Uncategorized";
      categoryCounts[category] = (categoryCounts[category] || 0) + 1;
    });

    return Object.entries(categoryCounts).map(([name, value]) => ({
      name,
      value,
      fill: COLORS.status[Math.min(Math.floor(value / 2) + 1, 6)] || "hsl(220, 13%, 46%)",
    }));
  }, [myTickets]);

  // Radar chart data for status distribution
  const radarChartData = useMemo(() => {
    const statusCounts = {
      New: 0,
      Processing: 0,
      Pending: 0,
      Solved: 0,
      Closed: 0,
    };

    myTickets.forEach((ticket) => {
      const statusLabel = getStatusLabel(ticket.status_id);
      if (statusCounts.hasOwnProperty(statusLabel)) {
        statusCounts[statusLabel]++;
      }
    });

    return Object.entries(statusCounts).map(([subject, value]) => ({
      subject,
      value,
      fullMark: Math.max(...Object.values(statusCounts), 1),
    }));
  }, [myTickets]);

  // Radial bar chart data for priority
  const radialBarChartData = useMemo(() => {
    const priorityCounts = {
      1: 0, // Very Low
      2: 0, // Low
      3: 0, // Medium
      4: 0, // High
      5: 0, // Very High
    };

    myTickets.forEach((ticket) => {
      const priorityId = ticket.priority_id || 3;
      if (priorityCounts[priorityId] !== undefined) {
        priorityCounts[priorityId]++;
      }
    });

    const maxCount = Math.max(...Object.values(priorityCounts), 1);

    return Object.entries(priorityCounts).map(([priorityId, count]) => ({
      name: getPriorityLabel(Number(priorityId)),
      value: count,
      fill: COLORS.priority[Number(priorityId)] || "hsl(38, 92%, 50%)",
      max: maxCount,
    }));
  }, [myTickets]);

  // Team Resolution Rate and Individual Contribution chart data
  const teamResolutionData = useMemo(() => {
    // Calculate team metrics
    const teamTotal = teamTickets.length;
    const teamResolved = teamTickets.filter(
      (t) => t.status_id === 5 || t.status_id === 6
    ).length;
    const teamResolutionRate = teamTotal > 0 
      ? parseFloat(((teamResolved / teamTotal) * 100).toFixed(1))
      : 0;

    // Calculate individual metrics
    const myResolved = myTickets.filter(
      (t) => t.status_id === 5 || t.status_id === 6
    ).length;
    const myTotal = myTickets.length;
    const myResolutionRate = myTotal > 0
      ? parseFloat(((myResolved / myTotal) * 100).toFixed(1))
      : 0;

    // Individual contribution to team (percentage of team's resolved tickets)
    const contributionPercent = teamResolved > 0
      ? parseFloat(((myResolved / teamResolved) * 100).toFixed(1))
      : 0;

    return [
      {
        category: "Team",
        total: teamTotal,
        resolved: teamResolved,
        resolutionRate: teamResolutionRate,
        contribution: null,
      },
      {
        category: "You",
        total: myTotal,
        resolved: myResolved,
        resolutionRate: myResolutionRate,
        contribution: contributionPercent,
      },
    ];
  }, [teamTickets, myTickets]);

  const chartConfig = {
    created: {
      label: "Created",
      color: "hsl(217, 91%, 60%)",
    },
    resolved: {
      label: "Resolved",
      color: "hsl(142, 71%, 45%)",
    },
    total: {
      label: "Total",
      color: "hsl(217, 91%, 60%)",
    },
    open: {
      label: "Open",
      color: "hsl(25, 95%, 53%)",
    },
  };

  const priorityChartConfig = {
    "Very Low": {
      label: "Very Low",
      color: COLORS.priority[1],
    },
    "Low": {
      label: "Low",
      color: COLORS.priority[2],
    },
    "Medium": {
      label: "Medium",
      color: COLORS.priority[3],
    },
    "High": {
      label: "High",
      color: COLORS.priority[4],
    },
    "Very High": {
      label: "Very High",
      color: COLORS.priority[5],
    },
  };

  const getCurrentPageTitle = () => "Analytics";

  return (
    <>
      <style dangerouslySetInnerHTML={{
        __html: `
          .recharts-tooltip-wrapper {
            padding: 0 !important;
            background: transparent !important;
            border: none !important;
            box-shadow: none !important;
          }
          .recharts-default-tooltip {
            padding: 0 !important;
            background: transparent !important;
            border: none !important;
            box-shadow: none !important;
          }
        `
      }} />
      <div className="h-full bg-background flex flex-col overflow-hidden">
      <div className="bg-card text-foreground border-b border-border shrink-0">
        <div className="flex items-center justify-between px-4 py-2 gap-4">
          <div className="flex items-center gap-3">
            <div className="text-lg font-semibold text-black uppercase tracking-wider">
              Analytics
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={fetchTickets}
              disabled={loading}
              className="text-xs"
            >
              <RefreshCw
                className={`w-3 h-3 ${loading ? "animate-spin" : ""}`}
              />
              Refresh
            </Button>
            {user?.user_id && <NotificationBell userId={user.user_id} />}
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-6" style={{ minHeight: 0 }}>
        <div className="max-w-7xl mx-auto space-y-6">
          {/* Summary Stats Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-base font-semibold">
                  Total Tickets
                </CardTitle>
                <Ticket className="h-5 w-5 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold">{stats.total}</div>
                <p className="text-xs text-muted-foreground">
                  All assigned tickets
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-base font-semibold">
                  Resolved
                </CardTitle>
                <CheckCircle2 className="h-5 w-5 text-green-500" />
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold">{stats.resolved}</div>
                <p className="text-xs text-muted-foreground">
                  {stats.resolutionRate}% resolution rate
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-base font-semibold">
                  In Progress
                </CardTitle>
                <Clock className="h-5 w-5 text-blue-500" />
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold">{stats.processing}</div>
                <p className="text-xs text-muted-foreground">
                  Currently being worked on
                </p>
              </CardContent>
            </Card>
          </div>

          {loading ? (
            <div className="flex justify-center items-center h-64">
              <RefreshCw className="w-8 h-8 animate-spin text-muted-foreground" />
            </div>
          ) : myTickets.length === 0 ? (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-12">
                <BarChart3 className="w-16 h-16 text-muted-foreground mb-4" />
                <p className="text-lg font-medium text-foreground mb-1">
                  No tickets found
                </p>
                <p className="text-sm text-muted-foreground">
                  Tickets assigned to you will appear here
                </p>
              </CardContent>
            </Card>
          ) : (
            <>
              {/* 2x3 Grid Layout for Charts (3 rows, 2 columns) */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Row 1, Col 1: Tickets Over Time - Interactive Bar Chart */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">Tickets Over Time (Last 7 Days)</CardTitle>
                  </CardHeader>
                  <CardContent className="flex items-center justify-center">
                    <ChartContainer config={chartConfig} className="h-[450px] w-full">
                      <BarChart 
                        data={timeSeriesData}
                        margin={{ top: 20, right: 20, bottom: 50, left: 60 }}
                      >
                        <defs>
                          <linearGradient id="fillCreated" x1="0" y1="0" x2="0" y2="1">
                            <stop
                              offset="5%"
                              stopColor="var(--color-created)"
                              stopOpacity={0.9}
                            />
                            <stop
                              offset="95%"
                              stopColor="var(--color-created)"
                              stopOpacity={0.4}
                            />
                          </linearGradient>
                          <linearGradient id="fillResolved" x1="0" y1="0" x2="0" y2="1">
                            <stop
                              offset="5%"
                              stopColor="var(--color-resolved)"
                              stopOpacity={0.9}
                            />
                            <stop
                              offset="95%"
                              stopColor="var(--color-resolved)"
                              stopOpacity={0.4}
                            />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} />
                        <XAxis
                          dataKey="date"
                          tickLine={false}
                          axisLine={false}
                          tickMargin={8}
                          angle={-30}
                          textAnchor="end"
                          height={50}
                          interval={0}
                          tickFormatter={(value) => {
                            const date = new Date(value);
                            return date.toLocaleDateString("en-US", {
                              month: "short",
                              day: "numeric",
                            });
                          }}
                        >
                          <Label
                            value="Date"
                            position="insideBottom"
                            offset={-5}
                            style={{ textAnchor: "middle", fill: "#6b7280", fontSize: 12, fontWeight: 500 }}
                          />
                        </XAxis>
                        <YAxis tickLine={false} axisLine={false} width={50}>
                          <Label
                            value="Number of Tickets"
                            angle={-90}
                            position="insideLeft"
                            offset={-5}
                            style={{ textAnchor: "middle", fill: "#6b7280", fontSize: 12, fontWeight: 500 }}
                          />
                        </YAxis>
                        <ChartTooltip
                          cursor={{ fill: "rgba(0, 0, 0, 0.05)", radius: 8 }}
                          contentStyle={{ padding: 0, backgroundColor: "transparent", border: "none" }}
                          wrapperStyle={{ padding: 0, backgroundColor: "transparent", border: "none", boxShadow: "none" }}
                          content={
                            <ChartTooltipContent
                              className="px-4 py-3 gap-2"
                              labelFormatter={(value) => {
                                return new Date(value).toLocaleDateString(
                                  "en-US",
                                  {
                                    month: "short",
                                    day: "numeric",
                                    year: "numeric",
                                  }
                                );
                              }}
                            />
                          }
                        />
                        <Legend 
                          wrapperStyle={{ paddingTop: "10px", paddingBottom: "10px", paddingLeft: "60px" }}
                          iconSize={12}
                          verticalAlign="top"
                          align="center"
                        />
                        <Bar
                          dataKey="created"
                          fill="url(#fillCreated)"
                          radius={[4, 4, 0, 0]}
                          name="Created"
                          animationDuration={800}
                          animationBegin={0}
                          isAnimationActive={true}
                        />
                        <Bar
                          dataKey="resolved"
                          fill="url(#fillResolved)"
                          radius={[4, 4, 0, 0]}
                          name="Resolved"
                          animationDuration={800}
                          animationBegin={200}
                          isAnimationActive={true}
                        />
                      </BarChart>
                    </ChartContainer>
                  </CardContent>
                </Card>

                {/* Row 1, Col 2: Priority Trends Over Time - Multi-Line Chart */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">Priority Trends Over Time (Last 7 Days)</CardTitle>
                  </CardHeader>
                  <CardContent className="flex items-center justify-center">
                    <ChartContainer config={priorityChartConfig} className="h-[450px] w-full">
                      <LineChart 
                        data={priorityDistributionOverTimeData}
                        margin={{ top: 60, right: 20, bottom: 50, left: 10 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" vertical={false} />
                        <XAxis
                          dataKey="date"
                          tickLine={false}
                          axisLine={false}
                          tickMargin={8}
                          angle={-30}
                          textAnchor="end"
                          height={50}
                          interval={0}
                          tickFormatter={(value) => {
                            const date = new Date(value);
                            return date.toLocaleDateString("en-US", {
                              month: "short",
                              day: "numeric",
                            });
                          }}
                        >
                          <Label
                            value="Date"
                            position="insideBottom"
                            offset={-5}
                            style={{ textAnchor: "middle", fill: "#6b7280", fontSize: 12, fontWeight: 500 }}
                          />
                        </XAxis>
                        <YAxis tickLine={false} axisLine={false} width={40}>
                          <Label
                            value="Number of Tickets"
                            angle={-90}
                            position="insideLeft"
                            style={{ textAnchor: "middle", fill: "#6b7280", fontSize: 12, fontWeight: 500 }}
                          />
                        </YAxis>
                        <ChartTooltip
                          cursor={{ stroke: "hsl(217, 91%, 60%)", strokeWidth: 1 }}
                          contentStyle={{ padding: 0, backgroundColor: "transparent", border: "none" }}
                          wrapperStyle={{ padding: 0, backgroundColor: "transparent", border: "none", boxShadow: "none" }}
                          content={
                            <ChartTooltipContent
                              className="px-4 py-3 gap-2"
                              labelFormatter={(value) => {
                                return new Date(value).toLocaleDateString(
                                  "en-US",
                                  {
                                    month: "short",
                                    day: "numeric",
                                    year: "numeric",
                                  }
                                );
                              }}
                            />
                          }
                        />
                        <Legend 
                          wrapperStyle={{ paddingTop: "10px", paddingBottom: "10px" }}
                          iconSize={12}
                          verticalAlign="top"
                          align="center"
                        />
                        <Line
                          type="monotone"
                          dataKey="Very High"
                          stroke={COLORS.priority[5]}
                          strokeWidth={2}
                          dot={{ fill: COLORS.priority[5], r: 2 }}
                          activeDot={{ fill: COLORS.priority[5], r: 4 }}
                          name="Very High"
                        />
                        <Line
                          type="monotone"
                          dataKey="High"
                          stroke={COLORS.priority[4]}
                          strokeWidth={2}
                          dot={{ fill: COLORS.priority[4], r: 2 }}
                          activeDot={{ fill: COLORS.priority[4], r: 4 }}
                          name="High"
                        />
                        <Line
                          type="monotone"
                          dataKey="Medium"
                          stroke={COLORS.priority[3]}
                          strokeWidth={2}
                          dot={{ fill: COLORS.priority[3], r: 2 }}
                          activeDot={{ fill: COLORS.priority[3], r: 4 }}
                          name="Medium"
                        />
                        <Line
                          type="monotone"
                          dataKey="Low"
                          stroke={COLORS.priority[2]}
                          strokeWidth={2}
                          dot={{ fill: COLORS.priority[2], r: 2 }}
                          activeDot={{ fill: COLORS.priority[2], r: 4 }}
                          name="Low"
                        />
                        <Line
                          type="monotone"
                          dataKey="Very Low"
                          stroke={COLORS.priority[1]}
                          strokeWidth={2}
                          dot={{ fill: COLORS.priority[1], r: 2 }}
                          activeDot={{ fill: COLORS.priority[1], r: 4 }}
                          name="Very Low"
                        />
                      </LineChart>
                    </ChartContainer>
                  </CardContent>
                </Card>

                {/* Row 2, Col 1: Tickets by Status - Stacked Radial Chart */}
                <Card className="flex flex-col">
                  <CardHeader className="items-center pb-0.5 pt-1.5">
                    <CardTitle className="text-sm md:text-base">Tickets by Status</CardTitle>
                    <CardDescription className="text-xs">
                      Processing and Resolved tickets distribution
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="flex flex-col items-center justify-center flex-1 pb-2 px-4 pt-4">
                    <ChartContainer
                      config={{
                        Processing: {
                          label: "Processing",
                          color: "hsl(199, 89%, 48%)", // Pleasant cyan/blue
                        },
                        Resolved: {
                          label: "Resolved",
                          color: "hsl(158, 64%, 52%)", // Pleasant emerald green
                        },
                      }}
                      className="w-full h-[200px] sm:h-[250px] md:h-[280px]"
                    >
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={statusChartData}
                            cx="50%"
                            cy="50%"
                            innerRadius={60}
                            outerRadius={100}
                            paddingAngle={2}
                            dataKey="value"
                            label={({ name, percent }) => `${(percent * 100).toFixed(0)}%`}
                            labelLine={false}
                          >
                            {statusChartData.map((entry, index) => {
                              const color = entry.name === "Processing" 
                                ? "hsl(199, 89%, 48%)" // Pleasant cyan/blue
                                : "hsl(158, 64%, 52%)"; // Pleasant emerald green
                              return (
                                <Cell key={`cell-${index}`} fill={color} />
                              );
                            })}
                          </Pie>
                          <ChartTooltip
                            contentStyle={{ padding: 0, backgroundColor: "transparent", border: "none" }}
                            wrapperStyle={{ padding: 0, backgroundColor: "transparent", border: "none", boxShadow: "none" }}
                            content={(props) => {
                              if (!props || !props.active || !props.payload || !props.payload.length) {
                                return null;
                              }
                              const data = props.payload[0];
                              const total = statusChartData.reduce((sum, item) => sum + item.value, 0);
                              const percentage = total > 0 ? ((data.value / total) * 100).toFixed(1) : 0;
                              return (
                                <ChartTooltipContent
                                  {...props}
                                  hideLabel
                                  className="px-4 py-3 gap-2"
                                  formatter={(value) => [`${value} tickets (${percentage}%) `, data.name]}
                                />
                              );
                            }}
                          />
                        </PieChart>
                      </ResponsiveContainer>
                    </ChartContainer>
                    <div className="flex flex-col items-center gap-3 mt-4 w-full">
                      <div className="flex items-center justify-center gap-1.5 leading-none font-medium text-xs sm:text-sm">
                        {(() => {
                          const processing = statusChartData.find((d) => d.name === "Processing")?.value || 0;
                          const resolved = statusChartData.find((d) => d.name === "Resolved")?.value || 0;
                          const total = processing + resolved;
                          const resolvedPercentage = total > 0 ? ((resolved / total) * 100).toFixed(1) : 0;
                          return `${resolvedPercentage}% resolved`;
                        })()}
                        <CheckCircle className="h-3 w-3 sm:h-4 sm:w-4" />
                      </div>
                      <div className="flex items-center justify-center gap-4 w-full">
                        {statusChartData.map((item, index) => {
                          const color = item.name === "Processing" 
                            ? "hsl(199, 89%, 48%)" // Pleasant cyan/blue
                            : "hsl(158, 64%, 52%)"; // Pleasant emerald green
                          const total = statusChartData.reduce((sum, i) => sum + i.value, 0);
                          const percentage = total > 0 ? ((item.value / total) * 100).toFixed(1) : 0;
                          return (
                            <div key={index} className="flex items-center gap-2">
                              <div 
                                className="w-3 h-3 rounded-full" 
                                style={{ backgroundColor: color }}
                              />
                              <span className="text-xs text-muted-foreground">
                                {item.name}: {item.value} ({percentage}%)
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Row 2, Col 2: Tickets by Source - Horizontal Bar */}
                {sourceChartData.length > 0 && (
                  <Card>
                    <CardHeader className="pb-1 pt-1.5">
                      <CardTitle className="text-sm md:text-base">Tickets by Source</CardTitle>
                      <CardDescription className="text-sm">
                        Total tickets from <span className="font-bold text-primary">{sourceChartData.length}</span> different sources
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="pb-2 pt-2 flex items-center justify-center">
                      <ChartContainer
                        config={(() => {
                          const config = {};
                          sourceChartData.forEach((entry) => {
                            config[entry.name] = {
                              label: entry.name,
                              color: entry.fill,
                            };
                          });
                          return config;
                        })()}
                        className="h-[200px] sm:h-[250px] md:h-[300px] w-full flex items-center justify-center"
                      >
                        <BarChart
                          accessibilityLayer
                          data={sourceChartData.sort((a, b) => b.value - a.value)}
                          layout="vertical"
                          margin={{
                            left: 30,
                            right: 30,
                            top: 30,
                            bottom: 30,
                          }}
                        >
                          <CartesianGrid strokeDasharray="3 3" horizontal={true} vertical={false} />
                          <XAxis 
                            type="number" 
                            dataKey="value"
                            tickLine={false}
                            axisLine={false}
                            tick={{ fontSize: 15 }}
                            padding={{ left: 10, right: 10 }}
                          >
                            <Label
                              value="Number of Tickets"
                              position="insideBottom"
                              offset={-20}
                              style={{ textAnchor: "middle", fill: "#6b7280", fontSize: 20, fontWeight: 500, paddingTop: "10px" }}
                            />
                          </XAxis>
                          <YAxis
                            dataKey="name"
                            type="category"
                            tickLine={false}
                            tickMargin={10}
                            axisLine={false}
                            width={65}
                            tick={{ fontSize: 15 }}
                            interval={0}
                            padding={{ top: 10, bottom: 10 }}
                          >
                            <Label
                              value="Source"
                              angle={-90}
                              position="insideLeft"
                              offset={-20}
                              style={{ textAnchor: "middle", fill: "#6b7280", fontSize: 20, fontWeight: 500, paddingLeft: "10px" }}
                            />
                          </YAxis>
                          <ChartTooltip
                            cursor={{ fill: "rgba(0, 0, 0, 0.05)" }}
                            contentStyle={{ padding: 0, backgroundColor: "transparent", border: "none" }}
                            wrapperStyle={{ padding: 0, backgroundColor: "transparent", border: "none", boxShadow: "none" }}
                            content={<ChartTooltipContent hideLabel className="px-4 py-3 gap-2" />}
                          />
                          {/* <Legend 
                            wrapperStyle={{ paddingTop: "15px", paddingBottom: "15px", paddingLeft: "10px", paddingRight: "10px" }}
                            iconSize={14}
                            verticalAlign="top"
                            align="center"
                          /> */}
                          <Bar 
                            dataKey="value" 
                            radius={[0, 5, 5, 0]}
                            name="Tickets"
                          >
                            {sourceChartData.map((entry, index) => (
                              <Cell
                                key={`cell-${index}`}
                                fill={entry.fill}
                              />
                            ))}
                          </Bar>
                        </BarChart>
                      </ChartContainer>
                    </CardContent>
                    <CardFooter className="flex-col items-start gap-0.5 text-sm pb-1.5 pt-0.5">
                      {/* <div className="text-muted-foreground leading-none text-xs">
                        Showing ticket distribution across all sources
                      </div>  */}
                    </CardFooter>
                  </Card>
                )}

                {/* Row 3: Team Resolution Rate & Individual Contribution - Spans both columns */}
                <Card className="md:col-span-2">
                  <CardHeader>
                    <CardTitle className="text-base">Team Resolution Rate & Your Contribution</CardTitle>
                    <CardDescription className="text-xs">
                      Team performance metrics and your individual contribution
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <ChartContainer
                      config={{
                        total: { label: "Total Tickets", color: "hsl(217, 91%, 60%)" },
                        resolved: { label: "Resolved", color: "hsl(142, 71%, 45%)" },
                        resolutionRate: { label: "Resolution Rate %", color: "hsl(217, 91%, 60%)" },
                        contribution: { label: "Contribution %", color: "hsl(38, 92%, 50%)" },
                      }}
                      className="h-[350px] w-full"
                    >
                      <BarChart
                        data={teamResolutionData}
                        layout="vertical"
                        margin={{
                          left: 80,
                          right: 80,
                          top: 20,
                          bottom: 40,
                        }}
                      >
                        <CartesianGrid strokeDasharray="3 3" horizontal={true} vertical={false} />
                        <XAxis 
                          type="number" 
                          domain={[0, 100]}
                          tickLine={false}
                          axisLine={false}
                          tick={{ fontSize: 11 }}
                          ticks={[0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100]}
                        >
                          <Label
                            value="Count / Percentage"
                            position="insideBottom"
                            offset={-15}
                            style={{ textAnchor: "middle", fill: "#6b7280", fontSize: 12, fontWeight: 500 }}
                          />
                        </XAxis>
                        <YAxis
                          dataKey="category"
                          type="category"
                          tickLine={false}
                          axisLine={false}
                          width={70}
                          tick={{ fontSize: 15, fontWeight: 500 }}
                        >
                          <Label
                            value="Category"
                            angle={-90}
                            offset={-15}
                            position="insideLeft"
                            style={{ textAnchor: "middle", fill: "#6b7280", fontSize: 20, fontWeight: 500 }}
                          />
                        </YAxis>
                        <ChartTooltip
                          cursor={{ fill: "rgba(0, 0, 0, 0.05)" }}
                          contentStyle={{ padding: 0, backgroundColor: "transparent", border: "none" }}
                          wrapperStyle={{ padding: 0, backgroundColor: "transparent", border: "none", boxShadow: "none" }}
                          content={({ active, payload, label }) => {
                            if (active && payload && payload.length) {
                              const data = payload[0].payload;
                              return (
                                <div className="bg-card border border-border rounded-lg p-4 shadow-lg">
                                  <p className="font-semibold mb-3 text-base">{label}</p>
                                  <div className="space-y-2 text-sm">
                                    <p className="flex items-center gap-2">
                                      <span className="text-blue-600 font-medium">Total:</span>
                                      <span>{data.total} tickets</span>
                                    </p>
                                    <p className="flex items-center gap-2">
                                      <span className="text-green-600 font-medium">Resolved:</span>
                                      <span>{data.resolved} tickets</span>
                                    </p>
                                    <p className="flex items-center gap-2">
                                      <span className="text-primary font-medium">Resolution Rate:</span>
                                      <span>{data.resolutionRate}%</span>
                                    </p>
                                    {data.contribution !== null && (
                                      <p className="flex items-center gap-2">
                                        <span className="text-amber-600 font-medium">Your Contribution:</span>
                                        <span>{data.contribution}% of team resolved</span>
                                      </p>
                                    )}
                                  </div>
                                </div>
                              );
                            }
                            return null;
                          }}
                        />
                        <Legend 
                          wrapperStyle={{ paddingTop: "20px", paddingBottom: "10px" }}
                          iconType="circle"
                          iconSize={12}
                          verticalAlign="top"
                          align="center"
                        />
                        <Bar 
                          dataKey="total" 
                          fill="hsl(217, 91%, 60%)" 
                          radius={[0, 4, 4, 0]}
                          name="Total Tickets"
                        />
                        <Bar 
                          dataKey="resolved" 
                          fill="hsl(142, 71%, 45%)" 
                          radius={[0, 4, 4, 0]}
                          name="Resolved"
                        />
                        <Bar 
                          dataKey="resolutionRate" 
                          fill="hsl(217, 91%, 80%)" 
                          radius={[0, 4, 4, 0]}
                          name="Resolution Rate %"
                        />
                        {teamResolutionData.some(d => d.contribution !== null) && (
                          <Bar 
                            dataKey="contribution" 
                            fill="hsl(38, 92%, 50%)" 
                            radius={[0, 4, 4, 0]}
                            name="Your Contribution %"
                          />
                        )}
                      </BarChart>
                    </ChartContainer>
                  </CardContent>
                  <CardFooter className="flex-col items-start gap-2 text-sm pt-4">
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 w-full text-xs">
                      <div>
                        <p className="text-muted-foreground">Team Total</p>
                        <p className="font-semibold text-base">{teamResolutionData[0]?.total || 0}</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">Team Resolved</p>
                        <p className="font-semibold text-base">{teamResolutionData[0]?.resolved || 0}</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">Team Rate</p>
                        <p className="font-semibold text-base">{teamResolutionData[0]?.resolutionRate || 0}%</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">Your Contribution</p>
                        <p className="font-semibold text-base">
                          {teamResolutionData[1]?.contribution || 0}%
                        </p>
                      </div>
                    </div>
                  </CardFooter>
                </Card>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
    </>
  );
}
