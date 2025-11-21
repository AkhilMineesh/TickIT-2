// pages/admin/dashboard.js
"use client";
import {
  LayoutDashboard,
  Tags,
  Users,
  ChartNoAxesCombined,
  BookCopy,
  Settings,
} from "lucide-react";
import { useState, useEffect, useMemo, useRef } from "react";
import Head from "next/head";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { Line, Doughnut, Bar } from "react-chartjs-2";
import profileIcon from "../../public/profile.png";
import { supabase } from "@/lib/supabaseClient";
import { clearUser, getUser } from "@/lib/auth";
import TicketStats from "./dashboard/TicketStats";
import EnhancedTicketDetail from "./tickets/EnhancedTicketDetail";
import NotificationBell from "./NotificationBell";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
  BarElement,
} from "chart.js";

// Register ChartJS components
ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
  BarElement
);

export default function AdminDashboard() {
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [activeTab, setActiveTab] = useState("dashboard");
  const [tickets, setTickets] = useState([]);
  const [filterStatus, setFilterStatus] = useState("all");
  const [filterCategory, setFilterCategory] = useState("all");
  const [filterSource, setFilterSource] = useState("all"); // all, glpi, email, chat, solman
  const [searchTerm, setSearchTerm] = useState("");
  const [timeRange, setTimeRange] = useState("7days");
  const [loading, setLoading] = useState(false);
  const [selectedTicket, setSelectedTicket] = useState(null);

  useEffect(() => {
    async function loadTickets() {
      setLoading(true);

      if (!supabase) {
        setLoading(false);
        return;
      }

      const now = new Date();
      let startDate = new Date();
      switch (timeRange) {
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

      let query = supabase
        .from("ticket_details")
        .select(
          `
          *,
          users: _users_requester_id ( full_name )
        `
        )
        .gte("created_at", startDate.toISOString());

      // Filter by source if specified
      if (filterSource === "glpi") {
        query = query.eq("requesttypes_id", 8); // GLPI Website
      } else if (filterSource === "email") {
        query = query.eq("requesttypes_id", 2); // Email
      } else if (filterSource === "chat") {
        query = query.eq("requesttypes_id", 7); // Chat
      } else if (filterSource === "solman") {
        // Solman tickets - filter by name pattern or add requesttypes_id if Solman has one
        // Option 1: If Solman has requesttypes_id (e.g., 3, 9, etc.), uncomment and set the correct ID:
        // query = query.eq("requesttypes_id", 3); // Adjust ID as needed

        // Option 2: Filter by name pattern (if Solman tickets have "Solman" or "SAP" in name)
        query = query.or(
          "name.ilike.%solman%,name.ilike.%SAP%,content.ilike.%solman%"
        );
      }
      // If "all", no source filter is applied

      // Apply status filter if specified
      if (filterStatus !== "all") {
        const statusMap = {
          new: 1,
          processing: 2,
          pending: 4,
          solved: 5,
          closed: 6,
        };
        if (statusMap[filterStatus]) {
          query = query.eq("status_id", statusMap[filterStatus]);
        }
      }

      // Apply category filter if specified
      if (filterCategory !== "all") {
        query = query.eq("itilcategory_id", parseInt(filterCategory));
      }

      // Apply search filter if specified
      if (searchTerm) {
        query = query.or(
          `name.ilike.%${searchTerm}%,content.ilike.%${searchTerm}%`
        );
      }

      const { data, error } = await query.order("created_at", {
        ascending: false,
      });

      if (error) {
        setTickets([]);
      } else {
        setTickets(data || []);
      }

      setLoading(false);
    }
    loadTickets();
  }, [timeRange, filterSource, filterStatus, filterCategory, searchTerm]);
  const user = getUser();
  const stats = useMemo(() => {
    const total = tickets.length;
    const newTickets = tickets.filter(
      (ticket) => ticket.status_label === "New"
    ).length;
    const pendingTickets = tickets.filter(
      (ticket) => ticket.status_label === "Pending"
    ).length;
    const assignedTickets = tickets.filter(
      (ticket) => ticket.status_label === "Processing (assigned)"
    ).length;
    const plannedTickets = tickets.filter(
      (ticket) => ticket.status_label === "Processing (planned)"
    ).length;
    const resolvedTickets = tickets.filter(
      (ticket) => ticket.status_label === "Solved"
    ).length;
    const closedTickets = tickets.filter(
      (ticket) => ticket.status_label === "Closed"
    ).length;
    const activeTickets =
      newTickets + pendingTickets + assignedTickets + plannedTickets;
    const completedTickets = resolvedTickets + closedTickets;

    return {
      totalTickets: total,
      NewTickets: newTickets,
      PendingTickets: pendingTickets,
      assignedTickets: assignedTickets,
      plannedTickets: plannedTickets,
      ResolvedTickets: resolvedTickets,
      ClosedTickets: closedTickets,
      activeTickets: activeTickets,
      completedTickets: completedTickets,
      resolutionRate:
        total > 0 ? ((completedTickets / total) * 100).toFixed(1) : 0,
      averageResponseTime: "2.4h", // Placeholder - would calculate from created_at vs first_response
      avgResolutionTime: "18.5h", // Placeholder - would calculate from created_at vs solved_at
    };
  }, [tickets]);

  const lineChartData = useMemo(() => {
    const formatLabel = (d) => {
      const dd = new Date(d);
      if (timeRange === "24h")
        return dd.toLocaleTimeString([], { hour: "2-digit" });
      return dd.toLocaleDateString([], { month: "short", day: "numeric" });
    };

    const now = new Date();
    const labels = [];
    const buckets = new Map();

    const pushLabel = (date) => {
      const key = formatLabel(date);
      labels.push(key);
      buckets.set(key, 0);
    };

    if (timeRange === "24h") {
      for (let i = 23; i >= 0; i--) {
        const d = new Date(now);
        d.setHours(now.getHours() - i, 0, 0, 0);
        pushLabel(d);
      }
    } else if (timeRange === "7days") {
      for (let i = 6; i >= 0; i--) {
        const d = new Date(now);
        d.setDate(now.getDate() - i);
        pushLabel(d);
      }
    } else {
      for (let i = 29; i >= 0; i--) {
        const d = new Date(now);
        d.setDate(now.getDate() - i);
        pushLabel(d);
      }
    }

    tickets.forEach((t) => {
      const key = formatLabel(t.created_at);
      if (buckets.has(key)) buckets.set(key, (buckets.get(key) || 0) + 1);
    });

    const createdCounts = labels.map((l) => buckets.get(l) || 0);

    return {
      labels,
      datasets: [
        {
          label: "Tickets Created",
          data: createdCounts,
          fill: false,
          backgroundColor: "rgb(75, 192, 192)",
          borderColor: "rgba(75, 192, 192, 0.8)",
          tension: 0.1,
        },
      ],
    };
  }, [tickets, timeRange]);

  const lineChartOptions = {
    responsive: true,
    plugins: {
      legend: {
        position: "top",
      },
      title: {
        display: true,
        text: "Tickets Over Time",
      },
    },
    scales: {
      y: {
        beginAtZero: true,
        title: {
          display: true,
          text: "Number of Tickets",
        },
      },
      x: {
        title: {
          display: true,
          text: "Month",
        },
      },
    },
  };

  const doughnutChartData = useMemo(() => {
    let open = 0;
    let inProgress = 0;
    let resolved = 0;
    let closed = 0;
    tickets.forEach((t) => {
      const s = (t.status_label || "").toLowerCase();
      if (s.includes("new") || s.includes("open")) open++;
      else if (
        s.includes("processing") ||
        s.includes("assigned") ||
        s.includes("planned")
      )
        inProgress++;
      else if (s.includes("solved") || s.includes("resolved")) resolved++;
      else if (s.includes("closed")) closed++;
    });
    return {
      labels: ["Open", "In Progress", "Resolved", "Closed"],
      datasets: [
        {
          label: "Tickets by Status",
          data: [open, inProgress, resolved, closed],
          backgroundColor: [
            "rgba(239, 68, 68, 0.8)",
            "rgba(59, 130, 246, 0.8)",
            "rgba(16, 185, 129, 0.8)",
            "rgba(107, 114, 128, 0.8)",
          ],
          borderColor: [
            "rgba(239, 68, 68, 1)",
            "rgba(59, 130, 246, 1)",
            "rgba(16, 185, 129, 1)",
            "rgba(107, 114, 128, 1)",
          ],
          borderWidth: 1,
        },
      ],
    };
  }, [tickets]);

  const barChartData = useMemo(() => {
    const counts = new Map();
    tickets.forEach((t) => {
      const cat = t.itilcategory_label || "Unknown";
      counts.set(cat, (counts.get(cat) || 0) + 1);
    });
    const sorted = Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5);
    const labels = sorted.map(([k]) => k);
    const data = sorted.map(([, v]) => v);
    return {
      labels,
      datasets: [
        {
          label: "Number of Tickets",
          data,
          backgroundColor: [
            "rgba(239, 68, 68, 0.8)",
            "rgba(245, 158, 11, 0.8)",
            "rgba(16, 185, 129, 0.8)",
            "rgba(59, 130, 246, 0.8)",
            "rgba(139, 92, 246, 0.8)",
          ],
          borderColor: [
            "rgba(239, 68, 68, 1)",
            "rgba(245, 158, 11, 1)",
            "rgba(16, 185, 129, 1)",
            "rgba(59, 130, 246, 1)",
            "rgba(139, 92, 246, 1)",
          ],
          borderWidth: 1,
        },
      ],
    };
  }, [tickets]);

  const barChartOptions = {
    responsive: true,
    plugins: {
      legend: {
        display: false,
      },
      title: {
        display: true,
        text: "Top Recurring Issues",
      },
    },
    scales: {
      y: {
        beginAtZero: true,
        title: {
          display: true,
          text: "Number of Tickets",
        },
      },
    },
  };

  const DashboardLoading = () => (
    <div className="space-y-6">
      <div className="h-14 rounded-2xl border border-white/30 bg-white/60 animate-pulse" />
      {/* Stats Loading Skeleton - matches new informative layout */}
      <div className="space-y-6">
        {/* Primary Metrics Row */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, idx) => (
            <div
              key={`primary-stat-${idx}`}
              className={`h-40 rounded-2xl border border-white/30 bg-white/50 animate-pulse ${
                idx === 0 ? "ring-2 ring-indigo-100" : ""
              }`}
            />
          ))}
        </div>
        {/* Status Breakdown Section */}
        <div>
          <div className="h-5 w-32 mb-4 rounded bg-white/50 animate-pulse" />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div
                key={`status-stat-${idx}`}
                className="h-36 rounded-2xl border border-white/30 bg-white/50 animate-pulse"
              />
            ))}
          </div>
        </div>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="space-y-6">
          <div className="h-48 rounded-2xl border border-white/30 bg-white/50 animate-pulse" />
          <div className="h-48 rounded-2xl border border-white/30 bg-white/50 animate-pulse" />
        </div>
        <div className="lg:col-span-2 space-y-6">
          <div className="h-80 rounded-2xl border border-white/30 bg-white/50 animate-pulse" />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="h-64 rounded-2xl border border-white/30 bg-white/50 animate-pulse" />
            <div className="h-64 rounded-2xl border border-white/30 bg-white/50 animate-pulse" />
          </div>
        </div>
      </div>
    </div>
  );
  // PDF Export Handler
  const handleExportPDF = async () => {
    try {
      const transformedTickets = tickets.map((ticket) => ({
        id: ticket.id,

        // Name (PDF uses ticket.name)
        name: ticket.name,

        // PDF uses status_label, not status
        status_label: ticket.status_label,

        // priority_label must match GLPI field
        priority_label: ticket.priority_label,

        // requester label expected in PDF
        _users_requester_label: ticket._users_requester_label,

        // created_at expected in PDF
        created_at: ticket.created_at,
      }));

      const res = await fetch("/api/export/pdf", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          tickets: transformedTickets,
          title: "TickIT Hub - Admin Ticket Report",
        }),
      });

      if (!res.ok) {
        console.error("PDF export failed!");
        return;
      }

      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);

      const a = document.createElement("a");
      a.href = url;
      a.download = "admin-ticket-report.pdf";
      a.click();

      window.URL.revokeObjectURL(url);
    } catch (err) {
      console.log("PDF error: ", err);
    }
  };

  // Enhanced Informative StatCard Component
  const StatCard = ({
    title,
    value,
    color,
    icon,
    total,
    subtitle,
    trend,
    trendValue,
    metadata,
    priority = "normal",
    badge,
  }) => {
    const percentage = total > 0 ? ((value / total) * 100).toFixed(1) : 0;
    const isHighlight = priority === "highlight";
    const isLarge = priority === "large";

    // Extract base color for progress bar
    const getProgressColor = () => {
      if (color.includes("indigo")) return "bg-indigo-500";
      if (color.includes("sky")) return "bg-sky-500";
      if (color.includes("amber")) return "bg-amber-500";
      if (color.includes("green")) return "bg-green-500";
      if (color.includes("blue")) return "bg-blue-500";
      if (color.includes("emerald")) return "bg-emerald-500";
      if (color.includes("purple")) return "bg-purple-500";
      if (color.includes("red")) return "bg-red-500";
      return "bg-gray-500";
    };

    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        whileHover={{ y: -2, scale: 1.01 }}
        className={`bg-white/80 backdrop-blur-xl rounded-xl sm:rounded-2xl border ${
          isHighlight
            ? "border-indigo-300 shadow-xl ring-2 ring-indigo-100"
            : isLarge
            ? "border-blue-200 shadow-lg"
            : "border-white/20 shadow-lg"
        } p-4 sm:p-5 hover:shadow-xl transition-all duration-300 relative overflow-hidden`}
      >
        {/* Decorative gradient overlay for highlight */}
        {isHighlight && (
          <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-indigo-100/20 to-transparent rounded-bl-full pointer-events-none" />
        )}

        <div className="relative">
          {/* Header with icon and badge */}
          <div className="flex items-start justify-between mb-3">
            <div
              className={`p-2.5 sm:p-3 rounded-xl ${color} ${
                isHighlight ? "ring-2 ring-indigo-200" : ""
              } transition-transform hover:scale-110`}
            >
              <span className="text-xl sm:text-2xl block">{icon}</span>
            </div>
            <div className="flex flex-col items-end gap-1">
              {badge && (
                <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-gray-100 text-gray-700">
                  {badge}
                </span>
              )}
              {trend && (
                <div
                  className={`flex items-center gap-1 text-xs font-semibold ${
                    trend === "up"
                      ? "text-green-600"
                      : trend === "down"
                      ? "text-red-600"
                      : "text-gray-500"
                  }`}
                >
                  {trend === "up" && <span>↑</span>}
                  {trend === "down" && <span>↓</span>}
                  {trendValue && <span>{trendValue}</span>}
                </div>
              )}
            </div>
          </div>

          {/* Main value */}
          <div className="mb-2">
            <p
              className={`${
                isHighlight
                  ? "text-3xl sm:text-4xl"
                  : isLarge
                  ? "text-2xl sm:text-3xl"
                  : "text-2xl sm:text-3xl"
              } font-bold text-gray-900`}
            >
              {typeof value === "number" ? value.toLocaleString() : value}
            </p>
            <p className="text-xs sm:text-sm text-gray-600 font-medium mt-0.5">
              {title}
            </p>
            {subtitle && (
              <p className="text-xs text-gray-500 mt-1">{subtitle}</p>
            )}
          </div>

          {/* Progress bar and percentage */}
          {total > 0 && typeof value === "number" && (
            <div className="mt-3 space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-gray-500 font-medium">Of total</span>
                <span className="text-gray-700 font-semibold">
                  {percentage}%
                </span>
              </div>
              <div className="flex-1 h-2 bg-gray-200 rounded-full overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${Math.min(percentage, 100)}%` }}
                  transition={{ duration: 0.8, ease: "easeOut" }}
                  className={`h-full rounded-full ${getProgressColor()}`}
                />
              </div>
            </div>
          )}

          {/* Metadata/Additional info */}
          {metadata && (
            <div className="mt-3 pt-3 border-t border-gray-200">
              <p className="text-xs text-gray-500">{metadata}</p>
            </div>
          )}
        </div>
      </motion.div>
    );
  };

  // Quick Actions Component
  const QuickActions = () => (
    <motion.div
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      className="bg-white/80 backdrop-blur-xl rounded-xl sm:rounded-2xl border border-white/20 shadow-lg p-4 sm:p-6"
    >
      <h3 className="font-semibold text-gray-900 mb-3 sm:mb-4 text-sm sm:text-base">
        Quick Actions
      </h3>
      <div className="grid grid-cols-2 gap-2 sm:gap-3">
        <button
          onClick={() => (window.location.href = "/chat")}
          className="p-2 sm:p-3 bg-blue-50 hover:bg-blue-100 rounded-lg sm:rounded-xl transition-colors text-blue-700 font-medium text-xs sm:text-sm cursor-pointer"
        >
          New Ticket
        </button>
        <button
          onClick={handleExportPDF}
          className="p-2 sm:p-3 bg-green-50 hover:bg-green-100 rounded-lg sm:rounded-xl transition-colors text-green-700 font-medium text-xs sm:text-sm cursor-pointer"
        >
          Generate Report
        </button>
        <button className="p-2 sm:p-3 bg-purple-50 hover:bg-purple-100 rounded-lg sm:rounded-xl transition-colors text-purple-700 font-medium text-xs sm:text-sm">
          AI Analysis
        </button>
        <button className="p-2 sm:p-3 bg-orange-50 hover:bg-orange-100 rounded-lg sm:rounded-xl transition-colors text-orange-700 font-medium text-xs sm:text-sm">
          Team Assign
        </button>
      </div>
    </motion.div>
  );

  // Recent Activity Component
  const RecentActivity = () => (
    <motion.div
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: 0.2 }}
      className="bg-white/80 backdrop-blur-xl rounded-xl sm:rounded-2xl border border-white/20 shadow-lg p-4 sm:p-6"
    >
      <h3 className="font-semibold text-gray-900 mb-3 sm:mb-4 text-sm sm:text-base">
        Recent Activity
      </h3>
      <div className="space-y-2 sm:space-y-3">
        {tickets.slice(0, 4).map((ticket, index) => (
          <div
            key={ticket.id}
            className="flex items-center gap-3 p-2 hover:bg-gray-50 rounded-lg transition-colors"
          >
            <div
              className={`w-2 h-2 rounded-full ${
                (ticket.status_label || ticket.status || "")
                  .toLowerCase()
                  .includes("new") ||
                (ticket.status_label || ticket.status || "")
                  .toLowerCase()
                  .includes("open")
                  ? "bg-red-500"
                  : (ticket.status_label || ticket.status || "")
                      .toLowerCase()
                      .includes("progress") ||
                    (ticket.status_label || ticket.status || "")
                      .toLowerCase()
                      .includes("processing") ||
                    (ticket.status_label || ticket.status || "")
                      .toLowerCase()
                      .includes("assigned") ||
                    (ticket.status_label || ticket.status || "")
                      .toLowerCase()
                      .includes("planned")
                  ? "bg-blue-500"
                  : (ticket.status_label || ticket.status || "")
                      .toLowerCase()
                      .includes("solved") ||
                    (ticket.status_label || ticket.status || "")
                      .toLowerCase()
                      .includes("resolved")
                  ? "bg-green-500"
                  : "bg-gray-500"
              }`}
            />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-gray-900 truncate">
                {ticket.name}
              </p>
              <p className="text-xs text-gray-500 truncate">
                {ticket.itilcategory_label}
              </p>
            </div>
            <span
              className={`px-2 py-1 rounded-full text-xs font-medium ${
                (ticket.priority_label || "") === "High"
                  ? "bg-red-100 text-red-700"
                  : (ticket.priority_label || "") === "Medium"
                  ? "bg-yellow-100 text-yellow-700"
                  : "bg-green-100 text-green-700"
              }`}
            >
              {ticket.priority_label}
            </span>
          </div>
        ))}
      </div>
    </motion.div>
  );

  // Get source label from requesttypes_id
  const getSourceFromRequestType = (requesttypesId) => {
    const sourceMap = {
      1: "Helpdesk",
      2: "Email",
      7: "Chat",
      8: "GLPI",
    };
    return sourceMap[requesttypesId] || "GLPI";
  };

  // Transform database ticket to EnhancedTicketDetail format
  const transformTicketForDetail = (ticket) => {
    return {
      id: ticket.id,
      title: ticket.name,
      description: ticket.content || ticket.name,
      status: ticket.status_label || "New",
      category: ticket.itilcategory_label || "Uncategorized",
      priority: ticket.priority_id || ticket.priority || 3,
      date: ticket.created_at || new Date().toISOString(),
      requester:
        ticket.users?.full_name || ticket._users_requester_label || "Unknown",
    };
  };

  // Handle ticket click
  const handleTicketClick = (ticket) => {
    const transformedTicket = transformTicketForDetail(ticket);
    // Store original ticket data for source detection
    transformedTicket._originalTicket = ticket;
    setSelectedTicket(transformedTicket);
  };

  console.log(tickets);
  // Render different content based on active tab
  const renderContent = () => {
    switch (activeTab) {
      case "dashboard":
        if (loading && tickets.length === 0) {
          return <DashboardLoading />;
        }

        return (
          <div className="space-y-6">
            {/* Header with Time Filter */}
            <motion.div
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 sm:gap-4"
            >
              <div>
                <h1 className="text-xl sm:text-2xl font-bold bg-gradient-to-br from-gray-900 to-gray-700 bg-clip-text text-transparent">
                  Welcome, {user?.full_name || "User"}.
                </h1>
              </div>
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 sm:gap-3 w-full sm:w-auto">
                <select
                  value={timeRange}
                  onChange={(e) => setTimeRange(e.target.value)}
                  className="w-full sm:w-auto cursor-pointer bg-white/80 text-black backdrop-blur-xl border border-white/20 rounded-lg sm:rounded-xl px-3 sm:px-4 py-2 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="24h">Last 24 hours</option>
                  <option value="7days">Last 7 days</option>
                  <option value="30days">Last 30 days</option>
                </select>
              </div>
            </motion.div>

            {/* Enhanced Stats Overview */}
            <div className="space-y-6">
              {/* Primary Metrics Row */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <StatCard
                  title="Total Tickets"
                  value={stats.totalTickets}
                  color="bg-indigo-500/10 text-indigo-600"
                  icon="📊"
                  total={stats.totalTickets}
                  subtitle={`${
                    timeRange === "24h"
                      ? "Last 24 hours"
                      : timeRange === "7days"
                      ? "Last 7 days"
                      : "Last 30 days"
                  }`}
                  priority="highlight"
                  trend="up"
                  trendValue="+12%"
                  badge="All Time"
                />
                <StatCard
                  title="Active Tickets"
                  value={stats.activeTickets}
                  color="bg-amber-500/10 text-amber-600"
                  icon="⚡"
                  total={stats.totalTickets}
                  subtitle="Requiring attention"
                  trend="down"
                  trendValue="-5%"
                  metadata={`${stats.NewTickets} new, ${stats.PendingTickets} pending`}
                />
                <StatCard
                  title="In Progress"
                  value={stats.assignedTickets + stats.plannedTickets}
                  color="bg-blue-500/10 text-blue-600"
                  icon="🔄"
                  total={stats.totalTickets}
                  subtitle="Being worked on"
                  metadata={`${stats.assignedTickets} assigned, ${stats.plannedTickets} planned`}
                />
                <StatCard
                  title="Resolution Rate"
                  value={`${stats.resolutionRate}%`}
                  color="bg-emerald-500/10 text-emerald-600"
                  icon="✅"
                  subtitle={`${stats.completedTickets} completed`}
                  trend="up"
                  trendValue="+3.2%"
                  metadata={`Avg: ${stats.avgResolutionTime}`}
                />
              </div>

              {/* Detailed Status Breakdown */}
              <div>
                <h3 className="text-sm font-semibold text-gray-700 mb-4 px-1 flex items-center gap-2">
                  <span className="w-1 h-4 bg-indigo-500 rounded-full"></span>
                  Status Breakdown
                </h3>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
                  <StatCard
                    title="New Tickets"
                    value={stats.NewTickets}
                    color="bg-sky-500/10 text-sky-600"
                    icon="🆕"
                    total={stats.totalTickets}
                    subtitle="Awaiting assignment"
                    metadata="Priority: High"
                    badge="Urgent"
                  />
                  <StatCard
                    title="Pending"
                    value={stats.PendingTickets}
                    color="bg-amber-500/10 text-amber-600"
                    icon="⏳"
                    total={stats.totalTickets}
                    subtitle="Awaiting response"
                    metadata="Avg wait: 4.2h"
                  />
                  <StatCard
                    title="Assigned"
                    icon="🗂️"
                    color="bg-green-500/10 text-green-600"
                    value={stats.assignedTickets}
                    total={stats.totalTickets}
                    subtitle="In active work"
                    metadata="Avg: 2.4h response"
                  />
                  <StatCard
                    title="Planned"
                    icon="📅"
                    color="bg-blue-500/10 text-blue-600"
                    value={stats.plannedTickets}
                    total={stats.totalTickets}
                    subtitle="Scheduled"
                    metadata="SLA: On track"
                  />
                  <StatCard
                    title="Resolved"
                    value={stats.ResolvedTickets}
                    color="bg-emerald-500/10 text-emerald-600"
                    icon="✅"
                    total={stats.totalTickets}
                    subtitle="Successfully solved"
                    metadata={`${
                      stats.completedTickets > 0
                        ? (
                            (stats.ResolvedTickets / stats.completedTickets) *
                            100
                          ).toFixed(0)
                        : 0
                    }% of completed`}
                  />
                  <StatCard
                    title="Closed"
                    value={stats.ClosedTickets}
                    color="bg-purple-500/10 text-purple-600"
                    icon="🔒"
                    total={stats.totalTickets}
                    subtitle="Finalized"
                    metadata="No further action"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6">
              {/* Left Sidebar */}
              <div className="space-y-4 sm:space-y-6 order-2 lg:order-1">
                <QuickActions />
                <RecentActivity />
              </div>

              {/* Main Charts Area */}
              <div className="lg:col-span-2 grid grid-cols-1 gap-4 sm:gap-6 order-1 lg:order-2">
                {/* Charts Section */}
                <div className="grid grid-cols-1 gap-6">
                  <div className="bg-white/80 backdrop-blur-xl rounded-xl sm:rounded-2xl border border-white/20 shadow-lg p-4 sm:p-6">
                    <h3 className="text-base sm:text-lg font-semibold text-gray-900 mb-3 sm:mb-4">
                      Tickets Over Time
                    </h3>
                    <div className="h-48 sm:h-64">
                      <Line
                        data={lineChartData}
                        options={{
                          ...lineChartOptions,
                          scales: {
                            ...lineChartOptions.scales,
                            x: {
                              ...lineChartOptions.scales.x,
                              title: {
                                ...lineChartOptions.scales.x.title,
                                text: timeRange === "24h" ? "Hour" : "Date",
                              },
                            },
                          },
                          maintainAspectRatio: false,
                        }}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
                    <div className="bg-white/80 backdrop-blur-xl rounded-xl sm:rounded-2xl border border-white/20 shadow-lg p-4 sm:p-6">
                      <h3 className="text-base sm:text-lg font-semibold text-gray-900 mb-3 sm:mb-4">
                        Tickets by Status
                      </h3>
                      <div className="h-48 sm:h-64">
                        <Doughnut
                          data={doughnutChartData}
                          options={{
                            responsive: true,
                            maintainAspectRatio: false,
                            plugins: {
                              legend: {
                                position: "bottom",
                              },
                            },
                          }}
                        />
                      </div>
                    </div>

                    <div className="bg-white/80 backdrop-blur-xl rounded-xl sm:rounded-2xl border border-white/20 shadow-lg p-4 sm:p-6">
                      <h3 className="text-base sm:text-lg font-semibold text-gray-900 mb-3 sm:mb-4">
                        Top Recurring Issues
                      </h3>
                      <div className="h-48 sm:h-64">
                        <Bar
                          data={barChartData}
                          options={{
                            ...barChartOptions,
                            maintainAspectRatio: false,
                          }}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        );
        break;

      case "tickets":
        return (
          <>
            {/* Filters Section */}
            <div className="mb-4 space-y-3">
              {/* Source Filter Buttons */}
              <div className="flex flex-wrap gap-2 sm:gap-3 items-center">
                <span className="text-sm font-medium text-gray-700">
                  Source:
                </span>
                <button
                  onClick={() => setFilterSource("all")}
                  className={`cursor-pointer px-3 sm:px-4 py-2 rounded-lg sm:rounded-xl transition-all text-xs sm:text-sm font-medium whitespace-nowrap ${
                    filterSource === "all"
                      ? "bg-blue-500 text-white shadow-md"
                      : "bg-white border border-gray-200 text-black hover:shadow-md"
                  }`}
                >
                  All
                </button>
                <button
                  onClick={() => setFilterSource("glpi")}
                  className={`cursor-pointer px-3 sm:px-4 py-2 rounded-lg sm:rounded-xl transition-all text-xs sm:text-sm font-medium whitespace-nowrap ${
                    filterSource === "glpi"
                      ? "bg-blue-500 text-white shadow-md"
                      : "bg-white border border-gray-200 text-black hover:shadow-md"
                  }`}
                >
                  GLPI
                </button>
                <button
                  onClick={() => setFilterSource("email")}
                  className={`cursor-pointer px-3 sm:px-4 py-2 rounded-lg sm:rounded-xl transition-all text-xs sm:text-sm font-medium whitespace-nowrap ${
                    filterSource === "email"
                      ? "bg-blue-500 text-white shadow-md"
                      : "bg-white border border-gray-200 text-black hover:shadow-md"
                  }`}
                >
                  Email
                </button>
                <button
                  onClick={() => setFilterSource("chat")}
                  className={`cursor-pointer px-3 sm:px-4 py-2 rounded-lg sm:rounded-xl transition-all text-xs sm:text-sm font-medium whitespace-nowrap ${
                    filterSource === "chat"
                      ? "bg-blue-500 text-white shadow-md"
                      : "bg-white border border-gray-200 text-black hover:shadow-md"
                  }`}
                >
                  Chat
                </button>
                <button
                  onClick={() => setFilterSource("solman")}
                  className={`cursor-pointer px-3 sm:px-4 py-2 rounded-lg sm:rounded-xl transition-all text-xs sm:text-sm font-medium whitespace-nowrap ${
                    filterSource === "solman"
                      ? "bg-blue-500 text-white shadow-md"
                      : "bg-white border border-gray-200 text-black hover:shadow-md"
                  }`}
                >
                  Solman
                </button>
              </div>

              {/* Search and Status Filters */}
              <div className="flex flex-wrap gap-2 sm:gap-3 items-center">
                <input
                  type="text"
                  placeholder="Search tickets..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="flex-1 min-w-[200px] px-3 sm:px-4 py-2 border border-gray-200 rounded-lg sm:rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <select
                  value={filterStatus}
                  onChange={(e) => setFilterStatus(e.target.value)}
                  className="px-3 sm:px-4 py-2 border border-gray-200 rounded-lg sm:rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="all">All Status</option>
                  <option value="new">New</option>
                  <option value="processing">Processing</option>
                  <option value="pending">Pending</option>
                  <option value="solved">Solved</option>
                  <option value="closed">Closed</option>
                </select>
              </div>
            </div>

            {/* Loading State */}
            {loading && tickets.length === 0 && (
              <div className="text-center py-12">
                <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
                <p className="mt-2 text-gray-500">Loading tickets...</p>
              </div>
            )}

            {/* No Tickets Message */}
            {!loading && tickets.length === 0 && (
              <div className="text-center py-12 bg-white/70 backdrop-blur rounded-xl border border-gray-200">
                <p className="text-gray-500">No tickets found</p>
                <p className="text-sm text-gray-400 mt-1">
                  {filterSource !== "all"
                    ? `No ${filterSource} tickets found`
                    : "Try adjusting your filters"}
                </p>
              </div>
            )}
            {/* Desktop Table View */}
            <div className="hidden md:block overflow-x-auto w-full rounded-xl border border-gray-200 shadow-md bg-white/70 backdrop-blur">
              <table className="w-full border-collapse">
                <thead className="bg-gray-50 text-gray-700 text-sm">
                  <tr>
                    {[
                      "ID",
                      "Name",
                      "Status",
                      "Priority",
                      "Category",
                      "Requester",
                    ].map((h) => (
                      <th
                        key={h}
                        className="py-3 px-4 font-semibold border-b border-gray-200 text-left"
                      >
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>

                <tbody className="text-sm text-gray-800">
                  {tickets.map((t, idx) => (
                    <tr
                      key={t.id}
                      onClick={() => handleTicketClick(t)}
                      className={`transition-all ${
                        idx % 2 === 0 ? "bg-white/50" : "bg-white"
                      } hover:bg-blue-50 cursor-pointer`}
                    >
                      {/* ID */}
                      <td className="py-3 px-4 border-b border-gray-200 font-medium text-gray-900">
                        #{t.id}
                      </td>

                      {/* Name */}
                      <td className="py-3 px-4 border-b border-gray-200 max-w-[260px] truncate">
                        {t.name}
                      </td>

                      {/* Status Label Badge */}
                      <td className="py-3 px-2 border-b border-gray-200">
                        <span
                          className={`px-3 py-1 rounded-full text-xs font-semibold
                              ${
                                {
                                  New: "bg-blue-100 text-blue-700",
                                  "Processing (assigned)":
                                    "bg-yellow-100 text-yellow-700",
                                  "Processing (planned)":
                                    "bg-yellow-100 text-yellow-700",
                                  Solved: "bg-green-100 text-green-700",
                                  Closed: "bg-gray-200 text-gray-700",
                                }[t.status_label] || "bg-gray-100 text-gray-700"
                              }
                            `}
                        >
                          {t.status_label}
                        </span>
                      </td>

                      {/* Priority Badge */}
                      <td className="py-3 px-2 border-b border-gray-200">
                        <span
                          className={`px-3 py-1 rounded-full text-xs font-semibold
                              ${
                                {
                                  "Very High": "bg-red-100 text-red-700",
                                  High: "bg-orange-100 text-orange-700",
                                  Medium: "bg-yellow-100 text-yellow-700",
                                  Low: "bg-green-100 text-green-700",
                                  "Very Low": "bg-gray-100 text-gray-600",
                                }[t.priority_label] ||
                                "bg-gray-100 text-gray-700"
                              }
                            `}
                        >
                          {t.priority_label}
                        </span>
                      </td>

                      {/* Category */}
                      <td className="py-1 px-2 border-b border-gray-200">
                        <span className="px-3 py-1 rounded-full bg-purple-100 text-purple-700 text-xs font-medium">
                          {t.itilcategory_label}
                        </span>
                      </td>

                      {/* Requester */}
                      <td className="py-3 px-2 border-b border-gray-200">
                        {t.users?.full_name}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile Card View */}
            <div className="md:hidden space-y-3">
              {tickets.map((t) => (
                <div
                  key={t.id}
                  onClick={() => handleTicketClick(t)}
                  className="bg-white/70 backdrop-blur rounded-xl border border-gray-200 shadow-md p-4 cursor-pointer hover:shadow-lg transition-shadow"
                >
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <div className="flex-1 min-w-0">
                      <div className="text-xs text-gray-500 mb-1">#{t.id}</div>
                      <div className="font-medium text-gray-900 text-sm mb-2 line-clamp-2">
                        {t.name}
                      </div>
                    </div>
                    <span
                      className={`px-2 py-1 rounded-full text-xs font-semibold whitespace-nowrap flex-shrink-0
                          ${
                            {
                              New: "bg-blue-100 text-blue-700",
                              "Processing (assigned)":
                                "bg-yellow-100 text-yellow-700",
                              "Processing (planned)":
                                "bg-yellow-100 text-yellow-700",
                              Solved: "bg-green-100 text-green-700",
                              Closed: "bg-gray-200 text-gray-700",
                            }[t.status_label] || "bg-gray-100 text-gray-700"
                          }
                        `}
                    >
                      {t.status_label}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <span
                      className={`px-2 py-1 rounded-full text-xs font-semibold
                          ${
                            {
                              "Very High": "bg-red-100 text-red-700",
                              High: "bg-orange-100 text-orange-700",
                              Medium: "bg-yellow-100 text-yellow-700",
                              Low: "bg-green-100 text-green-700",
                              "Very Low": "bg-gray-100 text-gray-600",
                            }[t.priority_label] || "bg-gray-100 text-gray-700"
                          }
                        `}
                    >
                      {t.priority_label}
                    </span>
                    <span className="px-2 py-1 rounded-full bg-purple-100 text-purple-700 text-xs font-medium">
                      {t.itilcategory_label}
                    </span>
                    {t.users?.full_name && (
                      <span className="px-2 py-1 rounded-full bg-gray-100 text-gray-700 text-xs">
                        {t.users.full_name}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {/* Enhanced Ticket Detail Overlay */}
            <AnimatePresence>
              {selectedTicket && (
                <EnhancedTicketDetail
                  ticket={selectedTicket}
                  onClose={() => setSelectedTicket(null)}
                  source={
                    selectedTicket._originalTicket
                      ? getSourceFromRequestType(
                          selectedTicket._originalTicket.requesttypes_id
                        )
                      : "GLPI"
                  }
                />
              )}
            </AnimatePresence>
          </>
        );
        break;
      // ... keep other cases (tickets, teams, reports, kb, settings) the same
      default:
        return (
          <div className="bg-white/80 backdrop-blur-xl rounded-2xl border border-white/20 shadow-lg p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              {activeTab.charAt(0).toUpperCase() + activeTab.slice(1)}
            </h3>
            <p className="text-gray-500">Content for {activeTab} section</p>
          </div>
        );
    }
  };

  // Individual sidebar button with modern styling
  const SidebarButton = ({ tab, icon, label, isActive }) => (
    <motion.button
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
      onClick={() => {
        setActiveTab(tab);
        setSidebarOpen(false);
      }}
      className={`w-full text-left flex items-center px-3 sm:px-4 py-2 sm:py-3 text-xs sm:text-sm font-medium rounded-lg sm:rounded-xl transition-all duration-300 cursor-pointer ${
        isActive
          ? "bg-gradient-to-r from-blue-500 to-indigo-600 text-white shadow-lg shadow-blue-500/25"
          : "text-gray-700 hover:bg-gray-100 hover:text-gray-900"
      }`}
    >
      <span className="mr-2 sm:mr-3 text-base sm:text-lg">{icon}</span>
      {label}
    </motion.button>
  );

  const handleLogout = async () => {
    try {
      await supabase?.auth?.signOut();
    } catch (error) {
      console.error("Logout error", error);
    } finally {
      // Clear localStorage
      if (typeof window !== "undefined") {
        localStorage.clear();
      }
      router.push("/login");
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/30 to-indigo-50/20">
      <Head>
        <title>Admin Dashboard - PowerGrid AI Ticketing</title>
        <meta
          name="description"
          content="Admin dashboard for PowerGrid AI Ticketing System"
        />
      </Head>

      <header className="sticky top-0 z-30 flex flex-col gap-3 md:flex-row md:items-center md:justify-between bg-white/80 backdrop-blur border-b border-white/40 px-3 sm:px-4 md:px-6 py-3 sm:py-4 shadow-sm">
        <div className="flex items-center gap-2 sm:gap-3">
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="p-2 hover:bg-gray-100 rounded-lg transition-all duration-200 active:scale-95"
            aria-label="Toggle menu"
          >
            {sidebarOpen ? (
              <svg
                className="w-5 h-5 sm:w-6 sm:h-6 text-gray-700"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
            ) : (
              <svg
                className="w-5 h-5 sm:w-6 sm:h-6 text-gray-700"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M4 6h16M4 12h16M4 18h16"
                />
              </svg>
            )}
          </button>
          <div className="p-1.5 sm:p-2 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-lg sm:rounded-xl shadow-lg">
            <span className="text-white font-bold text-base sm:text-lg">
              PG
            </span>
          </div>
          <div>
            <p className="text-xs sm:text-lg font-semibold text-gray-900">
              PowerGrid Admin
            </p>
            {/* <p className="text-xs text-gray-500 hidden sm:block">Orchestrating enterprise support</p> */}
          </div>
        </div>
        <div className="flex items-center gap-2 sm:gap-4 text-sm text-gray-600">
          <span className="hidden lg:inline-flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            All systems operational
          </span>
          <NotificationBell />
          <button
            onClick={handleLogout}
            className="cursor-pointer px-3 sm:px-4 py-1.5 sm:py-2 rounded-lg sm:rounded-xl bg-gray-900 text-white text-xs sm:text-sm font-semibold shadow-lg hover:bg-gray-800 transition-colors whitespace-nowrap"
          >
            Logout
          </button>
        </div>
      </header>

      <div className="flex relative">
        {/* Backdrop Overlay - All Screen Sizes */}
        <AnimatePresence>
          {sidebarOpen && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="fixed inset-0 bg-black/50 z-40"
              onClick={() => setSidebarOpen(false)}
            />
          )}
        </AnimatePresence>

        {/* Enhanced Sidebar - Overlay on All Screens */}
        <AnimatePresence>
          {sidebarOpen && (
            <motion.aside
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{
                type: "spring",
                stiffness: 300,
                damping: 30,
              }}
              className="fixed left-0 top-0 z-50 w-64 sm:w-72 md:w-80 lg:w-64 h-screen bg-white/95 backdrop-blur-xl shadow-2xl overflow-y-auto border-r border-gray-200/50"
            >
              <div className="p-4 sm:p-6">
                {/* Sidebar Header with Close Button */}
                <div className="flex items-center justify-between mb-6">
                  <div className="flex items-center gap-2 sm:gap-3">
                    <div className="p-2 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-lg">
                      <span className="text-white font-bold text-sm">PG</span>
                    </div>
                    <div>
                      <p className="text-xs sm:text-sm font-semibold text-gray-900">
                        PowerGrid
                      </p>
                      <p className="text-xs text-gray-500">Admin Portal</p>
                    </div>
                  </div>
                  <button
                    onClick={() => setSidebarOpen(false)}
                    className="p-2 hover:bg-gray-100 rounded-lg transition-all duration-200 active:scale-95"
                    aria-label="Close menu"
                  >
                    <svg
                      className="w-5 h-5 text-gray-700"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M6 18L18 6M6 6l12 12"
                      />
                    </svg>
                  </button>
                </div>
                {/* Navigation */}
                <nav className="space-y-1 sm:space-y-2">
                  <SidebarButton
                    tab="dashboard"
                    icon={<LayoutDashboard size={20} />}
                    label="Dashboard"
                    isActive={activeTab === "dashboard"}
                  />
                  <SidebarButton
                    tab="tickets"
                    icon={<Tags size={20} />}
                    label="Tickets"
                    isActive={activeTab === "tickets"}
                  />
                  <SidebarButton
                    tab="teams"
                    icon={<Users size={20} />}
                    label="Teams & Agents"
                    isActive={activeTab === "teams"}
                  />
                  <SidebarButton
                    tab="reports"
                    icon={<ChartNoAxesCombined size={20} />}
                    label="Reports & Analytics"
                    isActive={activeTab === "reports"}
                  />
                  <SidebarButton
                    tab="kb"
                    icon={<BookCopy size={20} />}
                    label="Knowledge Base"
                    isActive={activeTab === "kb"}
                  />
                  <SidebarButton
                    tab="settings"
                    icon={<Settings size={20} />}
                    label="Settings"
                    isActive={activeTab === "settings"}
                  />
                </nav>

                {/* User Profile */}
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.5 }}
                  className="mt-8 pt-8 border-t border-gray-200"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-full flex items-center justify-center">
                      <span className="text-white font-semibold text-sm">
                        {user?.full_name?.charAt(0) || "U"}
                      </span>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-900">
                        {user?.full_name || "User"}
                      </p>
                      <p className="text-xs text-gray-500">
                        {user?.role == "admin" ? "Administrator" : "Employee"}
                      </p>
                    </div>
                  </div>
                </motion.div>
              </div>
            </motion.aside>
          )}
        </AnimatePresence>

        {/* Main content */}
        <div className="flex-1 p-3 sm:p-4 md:p-6 w-full min-w-0">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.3 }}
            >
              {renderContent()}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
