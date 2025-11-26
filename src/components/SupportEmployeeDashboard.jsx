"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import { motion } from "framer-motion";
import { useRouter } from "next/navigation";
import {
  Ticket,
  CheckCircle2,
  AlertCircle,
  User,
  Search,
  LayoutDashboard,
  ArrowRight,
  Clock,
  Activity,
  X,
  BookCopy,
  RefreshCw,
  AlertTriangle,
  CircleDot,
  Calendar,
  Mail,
  MessageSquare,
  Globe,
} from "lucide-react";
import { supabase } from "@/lib/supabaseClient";
import { clearUser, getUser } from "@/lib/auth";
import NotificationBell from "./NotificationBell";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "./ui/card";
import { Badge } from "./ui/badge";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "./ui/chart";
import {
  Bar,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  LineChart,
  BarChart,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  Treemap,
  Cell,
} from "recharts";

const COLORS = {
  new: "#3b82f6",
  processing: "#f59e0b",
  pending: "#f97316",
  solved: "#10b981",
  closed: "#6b7280",
};

const CHART_COLORS = ["#3b82f6", "#f59e0b", "#f97316", "#10b981", "#6b7280", "#8b5cf6"];

const gridStyle = {
  gridTemplateColumns: "20% 35% 45%",
  height: "calc(100vh - 68px)",
  minHeight: "calc(100vh - 68px)",
  overflow: "hidden",
};
const assignedListMaxHeight = "calc((100vh - 68px) / 2 - 110px)";

export default function SupportEmployeeDashboard() {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [myTickets, setMyTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterStatus, setFilterStatus] = useState("all"); // all, new, processing, pending, solved, closed
  const [filterSource, setFilterSource] = useState("all"); // all, chat, email, glpi
  const [filterDateRange, setFilterDateRange] = useState("all"); // all, 24h, 7days, 30days
  const [openTabs, setOpenTabs] = useState([]);
  const [activeTabId, setActiveTabId] = useState(null);
  const [mounted, setMounted] = useState(false);
  const [trendMode, setTrendMode] = useState("activity");

  useEffect(() => {
    if (openTabs.length === 0) {
      setActiveTabId(null);
      return;
    }
    if (!openTabs.some((tab) => tab.id === activeTabId)) {
      setActiveTabId(openTabs[openTabs.length - 1].id);
    }
  }, [openTabs, activeTabId]);

  // Handle client-side only operations
  useEffect(() => {
    setMounted(true);
    const currentUser = getUser();

    if (!currentUser) {
      router.push("/login");
      return;
    }

    // Verify user is a support employee
    const userRole = (currentUser.role || "").toLowerCase();
    if (userRole !== "support employee") {
      console.warn("User is not a support employee, redirecting...");
      router.push("/login");
      return;
    }

    setUser(currentUser);
  }, [router]);

  // Fetch my assigned tickets - made available as a function for manual refresh
  const fetchTickets = useCallback(async () => {
    if (!user) return;

    try {
      setLoading(true);

      const userId = user.user_id;
      const userEmail = user.email;
      const username = user.username;

      console.log(
        "SupportEmployeeDashboard: Fetching tickets for user:",
        userId
      );

      // Fetch tickets from ticket_details table assigned to this user
      // Note: _users_id_assign might be bigint (GLPI ID) or text (user_id)
      // To avoid glpi_id dependency, fetch all tickets and filter client-side
      let allTicketDetails = [];
      let ticketsError = null;
      
      try {
        const result = await supabase
          .from("ticket_details")
          .select("*")
          .order("created_at", { ascending: false });
        
        allTicketDetails = result.data || [];
        ticketsError = result.error;
      } catch (err) {
        console.error("Error fetching ticket_details:", err);
        ticketsError = err;
      }

      // Filter tickets client-side to match user_id, email, or username
      // This avoids glpi_id dependency and works with both bigint and text assignments
      const myAssignedTickets = (allTicketDetails || []).filter((ticket) => {
        const assignedTo = ticket._users_id_assign;
        // Match by user_id (string), email, or username
        // Convert to string for comparison to handle both bigint and text
        const assignedToStr = String(assignedTo || "");
        return (
          assignedToStr === String(userId) ||
          assignedToStr === String(userEmail) ||
          assignedToStr === String(username)
        );
      });

      if (ticketsError) {
        console.error("Error fetching ticket_details:", ticketsError);
        // Continue execution even if there's an error - we'll just have an empty array
      }

      // Fetch all tickets from solman_tickets table
      const { data: allSolmanTickets, error: solmanError } = await supabase
        .from("solman_tickets")
        .select("*")
        .order("created_at", { ascending: false });

      if (solmanError) {
        console.error("Error fetching solman_tickets:", solmanError);
      }

      // Filter Solman tickets by assigned_to matching current user
      // assigned_to is text, so match against user_id, email, username, or glpi_id
      const userGlpiId = user.glpi_id ? String(user.glpi_id) : null;
      const solmanTickets = (allSolmanTickets || []).filter((ticket) => {
        const assignedTo = ticket.assigned_to;
        if (!assignedTo) return false; // Skip unassigned tickets
        
        const assignedToStr = String(assignedTo).toLowerCase();
        return (
          assignedToStr === String(userId).toLowerCase() ||
          assignedToStr === String(userEmail).toLowerCase() ||
          assignedToStr === String(username).toLowerCase() ||
          (userGlpiId && assignedToStr === userGlpiId.toLowerCase())
        );
      });

      // Normalize solman tickets to match ticket_details structure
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
        users:
          ticket.requester_name || ticket.requester_email
            ? {
                full_name: ticket.requester_name || ticket.requester_email,
                email: ticket.requester_email || null,
              }
            : null,
      }));

      // Merge both ticket sources
      const allTickets = [
        ...(myAssignedTickets || []),
        ...normalizedSolmanTickets,
      ];

      // Sort by created_at (most recent first)
      allTickets.sort((a, b) => {
        const dateA = new Date(a.created_at);
        const dateB = new Date(b.created_at);
        return dateB - dateA;
      });

      setMyTickets(allTickets);
      console.log(
        `SupportEmployeeDashboard: Loaded ${
          myAssignedTickets?.length || 0
        } ticket_details (assigned to user) and ${
          normalizedSolmanTickets.length
        } solman_tickets (assigned to user, filtered from ${allSolmanTickets?.length || 0} total) (total: ${allTickets.length} tickets)`
      );
    } catch (error) {
      console.error("Error:", error);
      setMyTickets([]);
    } finally {
      setLoading(false);
    }
  }, [user, supabase]);

  // Set up auto-refresh and real-time subscriptions
  useEffect(() => {
    if (!mounted || !user) {
      return;
    }

    // Initial fetch
    fetchTickets();

    // Auto-refresh every 30 seconds
    const interval = setInterval(fetchTickets, 30000);

    // Real-time subscription for ticket_details updates
    // Listen to all events (*) to catch INSERT, UPDATE, DELETE
    const ticketDetailsSubscription = supabase
      .channel(`ticket-details-updates-${user.user_id}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "ticket_details",
          filter: `_users_id_assign=eq.${user.user_id}`,
        },
        (payload) => {
          console.log("Ticket details updated (real-time):", payload);
          fetchTickets();
        }
      )
      .subscribe();

    // Real-time subscription for solman_tickets updates
    // Since assigned_to is text and might match user_id, email, username, or glpi_id,
    // we listen to all changes and filter client-side in fetchTickets
    const solmanSubscription = supabase
      .channel(`solman-tickets-updates-${user.user_id}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "solman_tickets",
        },
        (payload) => {
          // Listen to all Solman ticket changes and refresh (fetchTickets will filter by assignment)
          console.log("Solman ticket updated (real-time):", payload);
          fetchTickets();
        }
      )
      .subscribe();

    return () => {
      clearInterval(interval);
      ticketDetailsSubscription.unsubscribe();
      solmanSubscription.unsubscribe();
    };
  }, [mounted, user, fetchTickets]);

  // Filter tickets
  const filteredTickets = useMemo(() => {
    let filtered = myTickets;

    // Filter by date range
    if (filterDateRange !== "all") {
      const now = new Date();
      let startDate = new Date();

      switch (filterDateRange) {
        case "24h":
          startDate.setHours(now.getHours() - 24);
          break;
        case "7days":
          startDate.setDate(now.getDate() - 7);
          break;
        case "30days":
          startDate.setDate(now.getDate() - 30);
          break;
        default:
          startDate.setDate(now.getDate() - 7);
      }

      filtered = filtered.filter((ticket) => {
        const ticketDate = new Date(ticket.created_at);
        return ticketDate >= startDate;
      });
    }

    // Filter by status
    if (filterStatus !== "all") {
      const statusMap = {
        new: [1],
        processing: [2],
        pending: [4],
        solved: [5],
        closed: [6],
      };
      if (statusMap[filterStatus]) {
        filtered = filtered.filter((t) =>
          statusMap[filterStatus].includes(t.status_id)
        );
      }
    }

    // Filter by source
    if (filterSource !== "all") {
      const sourceMap = {
        chat: 7,
        email: 2,
        glpi: 8,
        solman: 9,
      };
      if (sourceMap[filterSource]) {
        filtered = filtered.filter(
          (t) => t.requesttypes_id === sourceMap[filterSource]
        );
      }
    }

    // Filter by search term
    if (searchTerm.trim()) {
      const searchLower = searchTerm.toLowerCase().trim();
      filtered = filtered.filter(
        (t) =>
          t.name?.toLowerCase().includes(searchLower) ||
          t.id?.toString().includes(searchLower) ||
          t.content?.toLowerCase().includes(searchLower)
      );
    }

    return filtered;
  }, [myTickets, filterStatus, filterSource, filterDateRange, searchTerm]);

  // Calculate stats
  const stats = useMemo(() => {
    return myTickets.reduce(
      (acc, t) => {
        acc.total++;
        if (t.status_id === 1) acc.new++;
        else if (t.status_id === 2) acc.processing++;
        else if (t.status_id === 4) acc.pending++;
        else if (t.status_id === 5) acc.solved++;
        else if (t.status_id === 6) acc.closed++;
        return acc;
      },
      { total: 0, new: 0, processing: 0, pending: 0, solved: 0, closed: 0 }
    );
  }, [myTickets]);

  const chartData = useMemo(() => {
    const last7Days = Array.from({ length: 7 }, (_, i) => {
      const date = new Date();
      date.setDate(date.getDate() - (6 - i));
      return date.toISOString().split("T")[0];
    });

    return last7Days.map((date) => {
      const dayTickets = myTickets.filter((t) => {
        const ticketDate = new Date(t.created_at).toISOString().split("T")[0];
        return ticketDate === date;
      });

      return {
        date: new Date(date).toLocaleDateString("en-US", { month: "short", day: "numeric" }),
        new: dayTickets.filter((t) => t.status_id === 1).length,
        processing: dayTickets.filter((t) => t.status_id === 2).length,
        pending: dayTickets.filter((t) => t.status_id === 4).length,
        solved: dayTickets.filter((t) => t.status_id === 5).length,
        closed: dayTickets.filter((t) => t.status_id === 6).length,
      };
    });
  }, [myTickets]);

  const radarData = useMemo(() => {
    const total = myTickets.length || 1;
    return [
      { subject: "New", A: (stats.new / total) * 100, fullMark: 100 },
      { subject: "Processing", A: (stats.processing / total) * 100, fullMark: 100 },
      { subject: "Pending", A: (stats.pending / total) * 100, fullMark: 100 },
      { subject: "Solved", A: (stats.solved / total) * 100, fullMark: 100 },
      { subject: "Closed", A: (stats.closed / total) * 100, fullMark: 100 },
    ];
  }, [stats, myTickets.length]);

  const treemapData = useMemo(() => {
    const categories = myTickets.reduce((acc, t) => {
      const cat = t.itilcategory_label || "Uncategorized";
      acc[cat] = (acc[cat] || 0) + 1;
      return acc;
    }, {});

    return Object.entries(categories).map(([name, value], index) => ({
      name,
      value,
      color: CHART_COLORS[index % CHART_COLORS.length],
    }));
  }, [myTickets]);

  const composedData = useMemo(() => {
    return chartData.map((day) => ({
      ...day,
      total: day.new + day.processing + day.pending + day.solved + day.closed,
      avg: Math.round(
        (day.new + day.processing + day.pending + day.solved + day.closed) / 5
      ),
    }));
  }, [chartData]);

  const statusChartData = useMemo(() => {
    return [
      { subject: "New", value: stats.new, color: COLORS.new },
      { subject: "Processing", value: stats.processing, color: COLORS.processing },
      { subject: "Pending", value: stats.pending, color: COLORS.pending },
      { subject: "Solved", value: stats.solved, color: COLORS.solved },
      { subject: "Closed", value: stats.closed, color: COLORS.closed },
    ];
  }, [stats]);

  const trendOptions = [
    { id: "activity", label: "Activity" },
    { id: "status", label: "Status" },
    { id: "category", label: "Categories" },
  ];

  const activeTab = openTabs.find((tab) => tab.id === activeTabId) || null;

  const handleTicketClick = useCallback(
    (ticket) => {
      setOpenTabs((prev) => {
        const alreadyOpen = prev.some((tab) => tab.id === ticket.id);
        if (alreadyOpen) {
          return prev;
        }
        return [...prev, { id: ticket.id, title: `#${ticket.id}`, ticket }];
      });
      setActiveTabId(ticket.id);
    },
    []
  );

  const closeTab = useCallback(
    (ticketId) => {
      setOpenTabs((prev) => {
        const remaining = prev.filter((tab) => tab.id !== ticketId);
        if (activeTabId === ticketId) {
          const nextTab = remaining[remaining.length - 1];
          setActiveTabId(nextTab ? nextTab.id : null);
        }
        return remaining;
      });
    },
    [activeTabId]
  );

  const getStatusColor = (statusId) => {
    const colors = {
      1: "bg-blue-100 text-blue-700", // New
      2: "bg-yellow-100 text-yellow-700", // Processing
      3: "bg-purple-100 text-purple-700", // Planned
      4: "bg-orange-100 text-orange-700", // Pending
      5: "bg-green-100 text-green-700", // Solved
      6: "bg-gray-100 text-gray-700", // Closed
    };
    return colors[statusId] || "bg-gray-100 text-gray-700";
  };

  const getStatusIcon = (statusId) => {
    const icons = {
      1: AlertCircle,
      2: Clock,
      3: CircleDot,
      4: AlertTriangle,
      5: CheckCircle2,
      6: CheckCircle2,
    };
    return icons[statusId] || CircleDot;
  };

  const getPriorityColor = (priorityId) => {
    const colors = {
      5: "bg-red-100 text-red-700 border border-red-200",
      4: "bg-orange-100 text-orange-700 border border-orange-200",
      3: "bg-yellow-100 text-yellow-700 border border-yellow-200",
      2: "bg-blue-100 text-blue-700 border border-blue-200",
      1: "bg-gray-100 text-gray-700 border border-gray-200",
    };
    return colors[priorityId] || "bg-gray-100 text-gray-700 border border-gray-200";
  };

  const getPriorityLabel = (priorityId) => {
    const labels = {
      5: "Very High",
      4: "High",
      3: "Medium",
      2: "Low",
      1: "Very Low",
    };
    return labels[priorityId] || "Medium";
  };

  const getSourceLabel = (requesttypesId) => {
    const sources = {
      2: "Email",
      7: "Chat",
      8: "GLPI",
      9: "Solman",
    };
    return sources[requesttypesId] || "Unknown";
  };

  const getSourceIcon = (requesttypesId) => {
    const icons = {
      2: Mail,
      7: MessageSquare,
      8: Globe,
      9: Activity,
    };
    return icons[requesttypesId] || Ticket;
  };

  const InlineTicketDetail = ({ ticket }) => {
    if (!ticket) {
      return null;
    }

    const StatusIcon = getStatusIcon(ticket.status_id);
    const SourceIcon = getSourceIcon(ticket.requesttypes_id);
    const priorityId = ticket.priority_id || 3;
    const priorityLabel = ticket.priority_label || getPriorityLabel(priorityId);
    const created = ticket.created_at
      ? new Date(ticket.created_at).toLocaleString()
      : "N/A";
    const updated = ticket.updated_at
      ? new Date(ticket.updated_at).toLocaleString()
      : "N/A";

    return (
      <div className="flex h-full flex-col gap-4">
        <div className="border-b border-gray-200 pb-4 space-y-3">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-xs uppercase tracking-wider text-gray-500">Ticket {ticket.requesttypes_label || "GLPI"}</p>
              <h2 className="text-xl font-semibold text-gray-900 line-clamp-2">{ticket.name || ticket.title}</h2>
            </div>
            <div className="flex items-center gap-2 text-xs text-gray-500">
              <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-gray-100 text-gray-700">
                <StatusIcon className="w-3 h-3" />
                {ticket.status_label || "Unknown"}
              </span>
              <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-gray-100 text-gray-700">
                <Activity className="w-3 h-3" />
                {ticket.requesttypes_label || "Source"}
              </span>
            </div>
          </div>
          <div className="flex items-center gap-3 text-xs text-gray-500 flex-wrap">
            <span className="inline-flex items-center gap-1">
              <CircleDot className="w-3 h-3" />
              Priority: {priorityLabel}
            </span>
            <span className="inline-flex items-center gap-1">
              <Calendar className="w-3 h-3" />
              Created: {created}
            </span>
            <span className="inline-flex items-center gap-1">
              <RefreshCw className="w-3 h-3" />
              Updated: {updated}
            </span>
          </div>
        </div>

        <div className="flex-1 space-y-4 overflow-auto">
          <section className="space-y-2">
            <h3 className="text-sm font-semibold text-gray-700">Description</h3>
            <p className="text-sm leading-relaxed text-gray-600">{ticket.content || ticket.description || "No description available."}</p>
          </section>

          <section className="space-y-2">
            <h3 className="text-sm font-semibold text-gray-700">Requester</h3>
            <p className="text-sm text-gray-600">
              {ticket.users?.full_name || ticket.users?.email || ticket._users_requester_label || "Unknown"}
            </p>
          </section>
        </div>
      </div>
    );
  };

  if (!mounted) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 via-blue-50/30 to-indigo-50/20">
        <div className="text-center">
          <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-blue-600 border-r-transparent"></div>
          <p className="mt-4 text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }
  return (
    <div className="h-screen bg-white">
      <div className="bg-white text-black shadow-none border-b border-gray-200">
        <div className="max-w-[1400px] mx-auto flex items-center justify-between px-4 py-3">
          <div className="flex items-center gap-3 uppercase tracking-[0.4em] text-xs">
            <LayoutDashboard className="w-5 h-5" />
            SUPPORT
          </div>
          <div className="rounded-2xl bg-white px-5 py-2 text-lg font-semibold text-black shadow-sm border border-gray-200">
            Welcome back, {user?.full_name || user?.email || "User"}
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={fetchTickets}
              disabled={loading}
              className="px-3 py-1 text-xs font-semibold text-black border border-gray-300 rounded-full hover:bg-gray-100 transition"
            >
              Refresh
            </button>
            <button
              onClick={() => router.push("/kb")}
              className="px-3 py-1 text-xs font-semibold text-black border border-gray-300 rounded-full hover:bg-gray-100 transition"
            >
              KB
            </button>
            {user?.user_id && <NotificationBell userId={user.user_id} />}
            <button
              onClick={() => {
                clearUser();
                router.push("/login");
              }}
              className="px-3 py-1 text-xs font-semibold text-black border border-gray-300 rounded-full hover:bg-gray-100 transition"
            >
              Logout
            </button>
          </div>
        </div>
      </div>

      <div className="grid gap-0 h-full" style={gridStyle}>
          <aside className="flex flex-col bg-white text-black h-full px-4 py-6 space-y-4 border-r border-gray-200 overflow-hidden">
            <div className="text-xs uppercase tracking-[0.3em] text-gray-500">Navigation</div>
            {["Dashboard", "Knowledge Base", "Analytics", "Team", "Settings"].map((label) => (
              <div
                key={label}
                className="flex items-center justify-between rounded-lg border border-gray-200/70 px-3 py-2 text-sm hover:bg-gray-100 transition cursor-pointer"
              >
                <span>{label}</span>
                <ArrowRight className="w-4 h-4 text-gray-500" />
              </div>
            ))}
          </aside>

          <div className="flex flex-col gap-4 h-full overflow-hidden">
            <section className="flex-[0.5] bg-white/90 border border-gray-200 rounded-2xl shadow flex flex-col h-full overflow-hidden">
              <div className="flex items-center justify-between px-5 py-3 border-b border-gray-200">
                <div>
                  <p className="text-[11px] uppercase tracking-widest text-gray-500">Assigned Tickets</p>
                  <h2 className="text-lg font-semibold text-gray-900">Ticket Queue</h2>
                </div>
                <span className="text-xs text-gray-500">Showing {filteredTickets.length} of {myTickets.length}</span>
              </div>
              <div
                className="flex-1 overflow-y-auto px-3 py-4 space-y-3"
                style={{ maxHeight: assignedListMaxHeight }}
              >
                {loading ? (
                  <div className="flex h-full items-center justify-center">
                    <div className="inline-block h-10 w-10 animate-spin rounded-full border-4 border-solid border-blue-600 border-r-transparent" />
                  </div>
                ) : filteredTickets.length === 0 ? (
                  <div className="flex h-full flex-col items-center justify-center text-center text-sm text-gray-500 space-y-2">
                    <Ticket className="w-10 h-10 text-gray-400" />
                    <p>{myTickets.length === 0 ? 'No tickets assigned yet.' : 'No tickets match the current filters.'}</p>
                    <button
                      onClick={() => {
                        setFilterStatus("all");
                        setFilterSource("all");
                        setFilterDateRange("all");
                        setSearchTerm("");
                      }}
                      className="px-3 py-1 text-xs font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700"
                    >
                      Clear Filters
                    </button>
                  </div>
                ) : (
                  filteredTickets.map((ticket, index) => {
                    const StatusIcon = getStatusIcon(ticket.status_id);
                    const SourceIcon = getSourceIcon(ticket.requesttypes_id);
                    const priorityId = ticket.priority_id || 3;

                    return (
                      <motion.div
                        key={ticket.id}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: index * 0.02 }}
                        className="border border-gray-200 rounded-2xl p-4 space-y-2 bg-white hover:shadow-lg cursor-pointer"
                        onClick={() => handleTicketClick(ticket)}
                      >
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <div className="flex items-center gap-2">
                            <h3 className="text-sm font-semibold text-gray-900">#{ticket.id}</h3>
                            <p className="text-sm text-gray-500 line-clamp-1">{ticket.name || 'Untitled Ticket'}</p>
                          </div>
                          <span className="text-[10px] uppercase tracking-wider text-gray-500">{ticket.requesttypes_label || 'Source'}</span>
                        </div>
                        <div className="flex flex-wrap items-center gap-2 text-xs text-gray-500">
                          <Badge className={`${getStatusColor(ticket.status_id)}`}>
                            <StatusIcon className="w-3 h-3" />
                            {ticket.status_label || 'Unknown'}
                          </Badge>
                          <Badge className={getPriorityColor(priorityId)}>
                            <AlertTriangle className="w-3 h-3" />
                            {getPriorityLabel(priorityId)}
                          </Badge>
                          <span className="flex items-center gap-1">
                            <SourceIcon className="w-3 h-3" />
                            {getSourceLabel(ticket.requesttypes_id)}
                          </span>
                          <span className="flex items-center gap-1">
                            <Calendar className="w-3 h-3" />
                            {new Date(ticket.created_at).toLocaleDateString('en-US', {
                              month: 'short',
                              day: 'numeric',
                              year: 'numeric',
                            })}
                          </span>
                          {ticket.users && (
                            <span className="flex items-center gap-1">
                              <User className="w-3 h-3" />
                              {ticket.users.full_name || ticket.users.email || 'Unknown'}
                            </span>
                          )}
                        </div>
                        <p className="text-sm text-gray-600 line-clamp-2">{ticket.content || 'No description available'}</p>
                      </motion.div>
                    );
                  })
                )}
              </div>
            </section>

            <section className="flex-[0.5] bg-white/90 border border-gray-200 rounded-2xl shadow h-full overflow-hidden">
              <div className="px-5 py-3 border-b border-gray-200">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-[11px] uppercase tracking-widest text-gray-500">Insights</p>
                    <h2 className="text-lg font-semibold text-gray-900">Ticket Trends</h2>
                  </div>
                  <div className="flex gap-2">
                    {trendOptions.map((option) => (
                      <button
                        key={option.id}
                        onClick={() => setTrendMode(option.id)}
                        className={`px-3 py-1 text-xs font-semibold rounded-full border ${
                          trendMode === option.id
                            ? "bg-black text-white border-black"
                            : "bg-white text-gray-600 border-gray-300"
                        }`}
                      >
                        {option.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
              <div className="flex-1 p-3">
                <Card className="h-full shadow-none border-0">
                  <CardContent className="h-full p-0">
                    <ChartContainer config={{}} className="h-full min-h-[220px]">
                      {trendMode === "activity" && (
                        <LineChart data={composedData} margin={{ top: 5, right: 10, left: 0, bottom: 5 }}>
                          <CartesianGrid strokeDasharray="3 3" />
                          <XAxis dataKey="date" tick={{ fontSize: 10 }} />
                          <YAxis tick={{ fontSize: 10 }} />
                          <ChartTooltip content={<ChartTooltipContent />} />
                          <Line dataKey="total" stroke="#3b82f6" strokeWidth={2} dot={{ r: 3 }} />
                          <Line dataKey="avg" stroke="#10b981" strokeWidth={2} dot={{ r: 3 }} />
                        </LineChart>
                      )}
                      {trendMode === "status" && (
                        <BarChart data={statusChartData} margin={{ top: 5, right: 10, left: 0, bottom: 5 }}>
                          <CartesianGrid strokeDasharray="3 3" />
                          <XAxis dataKey="subject" tick={{ fontSize: 10 }} />
                          <YAxis tick={{ fontSize: 10 }} />
                          <ChartTooltip content={<ChartTooltipContent />} />
                          <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                            {statusChartData.map((entry) => (
                              <Cell key={entry.subject} fill={entry.color} />
                            ))}
                          </Bar>
                        </BarChart>
                      )}
                      {trendMode === "category" && (
                        <Treemap data={treemapData} dataKey="value" stroke="#fff" fill="#8884d8">
                          <ChartTooltip content={<ChartTooltipContent />} />
                        </Treemap>
                      )}
                    </ChartContainer>
                  </CardContent>
                </Card>
              </div>
              <div className="px-5 pb-4">
                {trendMode === "activity" && (
                  <div className="text-xs text-gray-600 flex gap-6">
                    <span>Total this week: <strong className="text-black">{stats.total}</strong></span>
                    <span>New: <strong className="text-blue-600">{stats.new}</strong></span>
                    <span>Solved: <strong className="text-emerald-600">{stats.solved}</strong></span>
                  </div>
                )}
                {trendMode === "status" && (
                  <div className="grid grid-cols-3 gap-2 text-xs text-gray-600">
                    {["new","processing","pending","solved","closed"].map((name) => (
                      <span key={name} className="flex flex-col gap-1 px-3 py-2 bg-gray-100 rounded-xl items-center">
                        <span className="text-[10px] uppercase tracking-wider text-gray-500">{name}</span>
                        <strong className="text-sm text-black">
                          {stats[name] ?? 0}
                        </strong>
                      </span>
                    ))}
                  </div>
                )}
                {trendMode === "category" && (
                  <div className="text-xs text-gray-600 grid grid-cols-2 gap-2">
                    {treemapData.slice(0, 4).map((entry) => (
                      <div key={entry.name} className="flex items-center justify-between bg-gray-100 px-3 py-2 rounded-xl">
                        <span className="truncate">{entry.name}</span>
                        <strong>{entry.value}</strong>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>
          </div>

          <section className="bg-white/90 border border-gray-200 rounded-2xl shadow flex flex-col h-full">
            <div className="flex items-center gap-2 border-b border-gray-200 px-3 py-2 overflow-x-auto">
              {openTabs.length === 0 ? (
                <span className="text-xs text-gray-500">Open a ticket to begin.</span>
              ) : (
                openTabs.map((tab) => {
                  const isActive = tab.id === activeTabId;
                  return (
                    <button
                      key={tab.id}
                      onClick={() => setActiveTabId(tab.id)}
                      className={`flex items-center gap-1 px-3 py-2 text-sm font-medium rounded-full border ${isActive ? 'bg-gray-100 border-gray-300 text-gray-900' : 'border-transparent text-gray-500 hover:bg-gray-100'}`}
                    >
                      <span>{tab.title}</span>
                      <span
                        role="button"
                        aria-label={`Close tab ${tab.title}`}
                        onClick={(event) => {
                          event.stopPropagation();
                          closeTab(tab.id);
                        }}
                        className="flex items-center justify-center p-0.5 rounded-full hover:bg-gray-200 cursor-pointer"
                      >
                        <X className="w-3 h-3 text-gray-500" />
                      </span>
                    </button>
                  );
                })
              )}
            </div>
            <div className="flex-1 overflow-y-auto p-4">
              {activeTab ? (
                <InlineTicketDetail ticket={activeTab.ticket} />
              ) : (
                <div className="flex h-full flex-col items-center justify-center text-sm text-gray-500">
                  <p className="text-sm">No ticket open.</p>
                  <p className="text-xs">Click a ticket from the list to open it in a tab.</p>
                </div>
              )}
            </div>
          </section>
      </div>
    </div>
  );
}