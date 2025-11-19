// pages/admin/dashboard.js
"use client";
import { LayoutDashboard, Tags, Users, ChartNoAxesCombined, BookCopy, Settings} from "lucide-react";
import { useState, useEffect, useMemo } from "react";
import Head from "next/head";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { Line, Doughnut, Bar } from "react-chartjs-2";
import profileIcon from "../../public/profile.png";
import { supabase } from "@/lib/supabaseClient";
import { clearUser, getUser } from '@/lib/auth'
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
  const [searchTerm, setSearchTerm] = useState("");
  const [timeRange, setTimeRange] = useState("7days");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    async function loadTickets() {
      setLoading(true);
  
      if (!supabase) {
        console.error("Supabase client not initialized.");
        setLoading(false);
        return;
      }
  
      const { data, error } = await supabase
        .from("ticket_details")
        .select(`
          *,
          users: _users_requester_id ( full_name )
        `)
        .order("id", { ascending: true });
  
      if (error) {
        console.error("Error fetching tickets:", error);
      } else {
        console.log("Admin tickets loaded:", data?.length ?? 0);
        setTickets(data || []);
      }

      setLoading(false);
    }
    loadTickets();
  }, []);
  const user = getUser()  
  const stats = useMemo(() => {
    const total = tickets.length;
    const newTickets = tickets.filter((ticket) => ticket.status_label === "New").length;
    const pendingTickets = tickets.filter((ticket) => ticket.status_label === "Pending").length;
    const assignedTickets = tickets.filter((ticket) => ticket.status_label === "Processing (assigned)").length;
    const plannedTickets = tickets.filter((ticket) => ticket.status_label === "Processing (planned)").length;
    const resolvedTickets = tickets.filter((ticket) => ticket.status_label === "Solved").length;
    const closedTickets = tickets.filter((ticket) => ticket.status_label === "Closed").length;
    const activeTickets = newTickets + pendingTickets + assignedTickets + plannedTickets;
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
      resolutionRate: total > 0 ? ((completedTickets / total) * 100).toFixed(1) : 0,
      averageResponseTime: "2.4h", // Placeholder - would calculate from created_at vs first_response
      avgResolutionTime: "18.5h", // Placeholder - would calculate from created_at vs solved_at
    };
  }, [tickets]);

  const lineChartData = useMemo(() => {
    const formatLabel = (d) => {
      const dd = new Date(d);
      if (timeRange === "24h") return dd.toLocaleTimeString([], { hour: "2-digit" });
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

  // Chart data for Tickets by Status (Doughnut Chart)
  const doughnutChartData = {
    labels: ["Open", "In Progress", "Resolved", "Closed"],
    datasets: [
      {
        label: "Tickets by Status",
        data: [18, 27, 27, 28],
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

  // Chart data for Top Recurring Issues (Bar Chart)
  const barChartData = {
    labels: [
      "VPN Access",
      "Password Reset",
      "Software Install",
      "Hardware",
      "Email Config",
    ],
    datasets: [
      {
        label: "Number of Tickets",
        data: [24, 18, 15, 12, 8],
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

  // Enhanced Stats Cards with modern design
  const StatCard = ({ title, value, icon, color, trend, details = [] }) => (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white/80 backdrop-blur-xl rounded-2xl border border-white/20 shadow-lg p-3 pt-3 pb-6 hover:shadow-xl transition-all duration-300"
    >
      <div className="flex flex-col items-center justify-between">
        {icon && (
          <span className={`mb-2 inline-flex h-10 w-10 items-center justify-center rounded-xl ${color}`}>
            {icon}
          </span>
        )}
        <p
          className={`text-md w-full text-center font-medium text-gray-600 font-${color}`}
        >
          {title}
        </p>

        <div>
          <p className="text-2xl font-bold text-center w-full text-gray-900 mt-1">
            {value}
          </p>
          {trend && (
            <p
              className={`text-xs mt-1 ${
                trend.includes("+") ? "text-green-600" : "text-red-600"
              }`}
            >
              {trend} from last week
            </p>
          )}
          {details.length > 0 && (
            <div className="mt-3 w-full space-y-2">
              {details.map((detail) => (
                <div
                  key={detail.label}
                  className="flex items-center justify-between text-sm text-gray-600"
                >
                  <span className="flex items-center gap-2">
                    <span>{detail.icon}</span>
                    <span>{detail.label}</span>
                  </span>
                  <span className={`font-semibold ${detail.color}`}>{detail.value}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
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
                idx === 0 ? 'ring-2 ring-indigo-100' : ''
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
    badge
  }) => {
    const percentage = total > 0 ? ((value / total) * 100).toFixed(1) : 0;
    const isHighlight = priority === "highlight";
    const isLarge = priority === "large";
    
    // Extract base color for progress bar
    const getProgressColor = () => {
      if (color.includes('indigo')) return 'bg-indigo-500';
      if (color.includes('sky')) return 'bg-sky-500';
      if (color.includes('amber')) return 'bg-amber-500';
      if (color.includes('green')) return 'bg-green-500';
      if (color.includes('blue')) return 'bg-blue-500';
      if (color.includes('emerald')) return 'bg-emerald-500';
      if (color.includes('purple')) return 'bg-purple-500';
      if (color.includes('red')) return 'bg-red-500';
      return 'bg-gray-500';
    };
    
    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        whileHover={{ y: -2, scale: 1.01 }}
        className={`bg-white/80 backdrop-blur-xl rounded-xl sm:rounded-2xl border ${
          isHighlight ? 'border-indigo-300 shadow-xl ring-2 ring-indigo-100' : 
          isLarge ? 'border-blue-200 shadow-lg' : 
          'border-white/20 shadow-lg'
        } p-4 sm:p-5 hover:shadow-xl transition-all duration-300 relative overflow-hidden`}
      >
        {/* Decorative gradient overlay for highlight */}
        {isHighlight && (
          <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-indigo-100/20 to-transparent rounded-bl-full pointer-events-none" />
        )}
        
        <div className="relative">
          {/* Header with icon and badge */}
          <div className="flex items-start justify-between mb-3">
            <div className={`p-2.5 sm:p-3 rounded-xl ${color} ${isHighlight ? 'ring-2 ring-indigo-200' : ''} transition-transform hover:scale-110`}>
              <span className="text-xl sm:text-2xl block">{icon}</span>
            </div>
            <div className="flex flex-col items-end gap-1">
              {badge && (
                <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-gray-100 text-gray-700">
                  {badge}
                </span>
              )}
              {trend && (
                <div className={`flex items-center gap-1 text-xs font-semibold ${
                  trend === 'up' ? 'text-green-600' : 
                  trend === 'down' ? 'text-red-600' : 
                  'text-gray-500'
                }`}>
                  {trend === 'up' && <span>↑</span>}
                  {trend === 'down' && <span>↓</span>}
                  {trendValue && <span>{trendValue}</span>}
                </div>
              )}
            </div>
          </div>
          
          {/* Main value */}
          <div className="mb-2">
            <p className={`${isHighlight ? 'text-3xl sm:text-4xl' : isLarge ? 'text-2xl sm:text-3xl' : 'text-2xl sm:text-3xl'} font-bold text-gray-900`}>
              {typeof value === 'number' ? value.toLocaleString() : value}
            </p>
            <p className="text-xs sm:text-sm text-gray-600 font-medium mt-0.5">{title}</p>
            {subtitle && (
              <p className="text-xs text-gray-500 mt-1">{subtitle}</p>
            )}
          </div>
          
          {/* Progress bar and percentage */}
          {total > 0 && typeof value === 'number' && (
            <div className="mt-3 space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-gray-500 font-medium">Of total</span>
                <span className="text-gray-700 font-semibold">{percentage}%</span>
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
      className="bg-white/80 backdrop-blur-xl rounded-2xl border border-white/20 shadow-lg p-6"
    >
      <h3 className="font-semibold text-gray-900 mb-4">Quick Actions</h3>
      <div className="grid grid-cols-2 gap-3">
        <button
          onClick={() => (window.location.href = "/chat")}
          className="p-3 bg-blue-50 hover:bg-blue-100 rounded-xl transition-colors text-blue-700 font-medium text-sm cursor-pointer"
        >
          New Ticket
        </button>
        <button
          onClick={handleExportPDF}
          className="p-3 bg-green-50 hover:bg-green-100 rounded-xl transition-colors text-green-700 font-medium text-sm cursor-pointer"
        >
          Generate Report
        </button>
        <button className="p-3 bg-purple-50 hover:bg-purple-100 rounded-xl transition-colors text-purple-700 font-medium text-sm">
          AI Analysis
        </button>
        <button className="p-3 bg-orange-50 hover:bg-orange-100 rounded-xl transition-colors text-orange-700 font-medium text-sm">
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
      className="bg-white/80 backdrop-blur-xl rounded-2xl border border-white/20 shadow-lg p-6"
    >
      <h3 className="font-semibold text-gray-900 mb-4">Recent Activity</h3>
      <div className="space-y-3">
        {tickets.slice(0, 4).map((ticket, index) => (
          <div
            key={ticket.id}
            className="flex items-center gap-3 p-2 hover:bg-gray-50 rounded-lg transition-colors"
          >
            <div
              className={`w-2 h-2 rounded-full ${
                ticket.status === "Open"
                  ? "bg-red-500"
                  : ticket.status === "In Progress"
                  ? "bg-blue-500"
                  : ticket.status === "Resolved"
                  ? "bg-green-500"
                  : "bg-gray-500"
              }`}
            />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-gray-900 truncate">
                {ticket.employeeName}
              </p>
              <p className="text-xs text-gray-500 truncate">
                {ticket.category}
              </p>
            </div>
            <span
              className={`px-2 py-1 rounded-full text-xs font-medium ${
                ticket.priority === "High"
                  ? "bg-red-100 text-red-700"
                  : ticket.priority === "Medium"
                  ? "bg-yellow-100 text-yellow-700"
                  : "bg-green-100 text-green-700"
              }`}
            >
              {ticket.priority}
            </span>
          </div>
        ))}
      </div>
    </motion.div>
  );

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
              className="flex items-center justify-between"
            >
              <div>
                <h1 className="text-2xl font-bold bg-gradient-to-br from-gray-900 to-gray-700 bg-clip-text text-transparent">
                  Welcome, {user?.full_name || 'User'}.
                </h1>
                {/* <p className="text-gray-500 mt-1">
                  Comprehensive overview of ticket management system
                </p> */}
              </div>
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 sm:gap-3 w-full sm:w-auto">
                

                <select
                  value={timeRange}
                  onChange={(e) => setTimeRange(e.target.value)}
                  className="border-1 border-black cursor-pointer bg-white/80 text-black backdrop-blur-xl border border-white/20 rounded-xl px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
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
                  subtitle={`${timeRange === "24h" ? "Last 24 hours" : timeRange === "7days" ? "Last 7 days" : "Last 30 days"}`}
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
                    metadata={`${stats.completedTickets > 0 ? ((stats.ResolvedTickets / stats.completedTickets) * 100).toFixed(0) : 0}% of completed`}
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

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Left Sidebar */}
              <div className="space-y-6">
                <QuickActions />
                <RecentActivity />
              </div>

              {/* Main Charts Area */}
              <div className="lg:col-span-2 grid grid-cols-1 gap-6">
                {/* Charts Section */}
                <div className="grid grid-cols-1 gap-6">
                  <div className="bg-white/80 backdrop-blur-xl rounded-2xl border border-white/20 shadow-lg p-6">
                    <h3 className="text-lg font-semibold text-gray-900 mb-4">
                      Tickets Over Time
                    </h3>
                    <div className="h-64">
                      <Line
                        data={lineChartData}
                        options={{
                          ...lineChartOptions,
                          maintainAspectRatio: false,
                        }}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="bg-white/80 backdrop-blur-xl rounded-2xl border border-white/20 shadow-lg p-6">
                      <h3 className="text-lg font-semibold text-gray-900 mb-4">
                        Tickets by Status
                      </h3>
                      <div className="h-64">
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

                    <div className="bg-white/80 backdrop-blur-xl rounded-2xl border border-white/20 shadow-lg p-6">
                      <h3 className="text-lg font-semibold text-gray-900 mb-4">
                        Top Recurring Issues
                      </h3>
                      <div className="h-64">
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

            {/* AI Insights Section */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 }}
              className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-2xl border border-blue-200 p-6"
            >
              <h3 className="text-lg font-semibold text-gray-900 mb-4">
                AI Insights & Recommendations
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <h4 className="font-medium text-gray-700 mb-3">
                    Top Suggested KB Articles
                  </h4>
                  <div className="space-y-2">
                    {[
                      "How to reset your password",
                      "VPN access troubleshooting",
                      "Email setup guide",
                    ].map((article, index) => (
                      <div
                        key={index}
                        className="flex items-center gap-3 p-3 bg-white rounded-xl border"
                      >
                        <div className="w-2 h-2 bg-green-500 rounded-full" />
                        <span className="text-sm text-gray-700">{article}</span>
                      </div>
                    ))}
                  </div>
                </div>
                <div>
                  <h4 className="font-medium text-gray-700 mb-3">
                    Performance Metrics
                  </h4>
                  <div className="space-y-3">
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-gray-600">
                        AI Resolution Rate
                      </span>
                      <span className="text-sm font-semibold text-green-600">
                        36%
                      </span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-gray-600">
                        Avg. Response Time
                      </span>
                      <span className="text-sm font-semibold text-blue-600">
                        2.3h
                      </span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-gray-600">
                        Customer Satisfaction
                      </span>
                      <span className="text-sm font-semibold text-purple-600">
                        94%
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        );
        break;

        case "tickets":
          return (
            <>

              <div className="mb-4 flex flex-wrap gap-2 sm:gap-3 items-end justify-end">
                  <button
                    onClick={() => (window.location.href = "/tickets/glpi")}
                    className="cursor-pointer flex-1 sm:flex-none px-3 sm:px-4 py-2 bg-white border text-black border-gray-200 rounded-lg sm:rounded-xl hover:shadow-md transition-shadow text-xs sm:text-sm font-medium whitespace-nowrap"
                  >
                    GLPI ↑
                  </button>

                  <button
                    onClick={() => (window.location.href = "/tickets/email")}
                    className="cursor-pointer flex-1 sm:flex-none px-3 sm:px-4 py-2 bg-white border text-black border-gray-200 rounded-lg sm:rounded-xl hover:shadow-md transition-shadow text-xs sm:text-sm font-medium whitespace-nowrap"
                  >
                    Email ↑
                  </button>

                  <button
                    onClick={() => (window.location.href = "/tickets/solman")}
                    className="cursor-pointer flex-1 sm:flex-none px-3 sm:px-4 py-2 bg-white border text-black border-gray-200 rounded-lg sm:rounded-xl hover:shadow-md transition-shadow text-xs sm:text-sm font-medium whitespace-nowrap"
                  >
                    Solman ↑
                  </button>
                </div>
              {/* Desktop Table View */}
              <div className="hidden md:block overflow-x-auto w-full rounded-xl border border-gray-200 shadow-md bg-white/70 backdrop-blur">
                
                <table className="w-full border-collapse">
                  <thead className="bg-gray-50 text-gray-700 text-sm">
                    <tr>
                      {["ID", "Name", "Status", "Priority", "Category", "Requester"].map((h) => (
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
                              "Processing (assigned)": "bg-yellow-100 text-yellow-700",
                              "Processing (planned)": "bg-yellow-100 text-yellow-700",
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
                            }[t.priority_label] || "bg-gray-100 text-gray-700"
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
      onClick={() => setActiveTab(tab)}
      className={`w-full text-left flex items-center px-4 py-3 text-sm font-medium rounded-xl transition-all duration-300 cursor-pointer ${
        isActive
          ? "bg-gradient-to-r from-blue-500 to-indigo-600 text-white shadow-lg shadow-blue-500/25"
          : "text-gray-700 hover:bg-gray-100 hover:text-gray-900"
      }`}
    >
      <span className="mr-3 text-lg">{icon}</span>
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
      if (typeof window !== 'undefined') {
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

      <header className="sticky top-0 z-30 flex flex-col gap-3 md:flex-row md:items-center md:justify-between bg-white/80 backdrop-blur border-b border-white/40 px-6 py-4 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-xl shadow-lg">
            <span className="text-white font-bold text-lg">PG</span>
          </div>
          <div>
            <p className="text-sm font-semibold text-gray-900">PowerGrid Admin</p>
            <p className="text-xs text-gray-500">Orchestrating enterprise support</p>
          </div>
        </div>
        <div className="flex items-center gap-4 text-sm text-gray-600">
          <span className="hidden sm:inline-flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            All systems operational
          </span>
          <button
            onClick={handleLogout}
            className="cursor-pointer px-4 py-2 rounded-xl bg-gray-900 text-white text-sm font-semibold shadow-lg hover:bg-gray-800 transition-colors"
          >
            Logout
          </button>
        </div>
      </header>

      <div className="flex">
        {/* Enhanced Sidebar */}
        <motion.div
          initial={{ x: -100, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          className={`${
            sidebarOpen ? "block" : "hidden"
          } md:block md:w-64 bg-white/80 backdrop-blur-xl h-screen sticky top-0 overflow-y-auto border-r border-gray-200/50`}
        >
          <div className="p-6">
            {/* Logo
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              className="flex items-center gap-3 mb-8"
            >
              <div className="p-2 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-xl shadow-lg">
                <span className="text-white font-bold text-lg">PG</span>
              </div>
              <div>
                <h1 className="font-bold text-gray-900">PowerGrid</h1>
                <p className="text-xs text-gray-500">Admin Portal</p>
              </div>
            </motion.div> */}


            {/* Navigation */}
            <nav className="space-y-2">
              <SidebarButton
                tab="dashboard"
                icon={<LayoutDashboard size = {20} />}
                label="Dashboard"
                isActive={activeTab === "dashboard"}
              />
              <SidebarButton
                tab="tickets"
                icon={<Tags size = {20} />}
                label="Tickets"
                isActive={activeTab === "tickets"}
              />
              <SidebarButton
                tab="teams"
                icon={<Users size = {20} />}
                label="Teams & Agents"
                isActive={activeTab === "teams"}
              />
              <SidebarButton
                tab="reports"
                icon={<ChartNoAxesCombined size = {20} />}
                label="Reports & Analytics"
                isActive={activeTab === "reports"}
              />
              <SidebarButton
                tab="kb"
                icon={<BookCopy size = {20} />}
                label="Knowledge Base"
                isActive={activeTab === "kb"}
              />
              <SidebarButton
                tab="settings"
                icon={<Settings size = {20} />}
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
                  <span className="text-white font-semibold text-sm">{user?.full_name?.charAt(0) || 'U'}</span>
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-900">
                  {user?.full_name || 'User'}
                  </p>
                  <p className="text-xs text-gray-500">{user?.role == 'admin' ? 'Administrator' : 'Employee'}</p>
                </div>
              </div>
            </motion.div>
          </div>
        </motion.div>

        {/* Main content */}
        <div className="flex-1 p-6">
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