"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import { useRouter } from "next/navigation";
import {
  FileText,
  Download,
  CheckCircle2,
  BarChart3,
  List,
  Calendar,
  Filter,
  Loader2,
  FileSpreadsheet,
  FileType,
  AlertTriangle,
} from "lucide-react";
import { supabase } from "@/lib/supabaseClient";
import { getUser } from "@/lib/auth";
import NotificationBell from "./NotificationBell";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "./ui/card";
import { Button } from "./ui/button";
import { Checkbox } from "./ui/checkbox";
import { Label } from "./ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "./ui/select";

export default function SupportReportsPage() {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [myTickets, setMyTickets] = useState([]);
  const [loading, setLoading] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [mounted, setMounted] = useState(false);

  // Report configuration
  const [timeRange, setTimeRange] = useState("30d");
  const [reportFormat, setReportFormat] = useState("pdf");
  const [includeOptions, setIncludeOptions] = useState({
    ticketList: true,
    statistics: true,
    statusBreakdown: true,
    priorityBreakdown: true,
    sourceBreakdown: true,
    timeAnalysis: false,
    resolutionMetrics: false,
  });

  useEffect(() => {
    setMounted(true);
    const currentUser = getUser();
    setUser(currentUser);
  }, []);

  // Fetch tickets based on time range
  const fetchTickets = useCallback(async () => {
    if (!user) return;

    try {
      setLoading(true);

      const userId = user.user_id;
      const userEmail = user.email;
      const username = user.username;

      // Calculate date range
      const now = new Date();
      const startDate = new Date();
      switch (timeRange) {
        case "24h":
          startDate.setHours(now.getHours() - 24);
          break;
        case "7d":
          startDate.setDate(now.getDate() - 7);
          break;
        case "30d":
          startDate.setDate(now.getDate() - 30);
          break;
        case "90d":
          startDate.setDate(now.getDate() - 90);
          break;
        case "all":
          startDate.setFullYear(2020);
          break;
      }

      // Fetch tickets from ticket_details table with requester username
      let allTicketDetails = [];
      try {
        const result = await supabase
          .from("ticket_details")
          .select(
            `
            *,
            requester: _users_requester_id (
              user_id,
              username,
              email,
              full_name
            )
          `
          )
          .gte("created_at", startDate.toISOString())
          .order("created_at", { ascending: false });

        allTicketDetails = result.data || [];
      } catch (err) {
        console.error("Error fetching ticket_details:", err);
      }

      // Filter tickets assigned to this user and add requester username
      // _users_id_assign references users.user_id (which is a name/string)
      // So we compare directly with user.user_id, and also check against full_name, email, username for flexibility
      const currentUserId = user.user_id ? String(user.user_id).toLowerCase().trim() : null;
      const currentUserFullName = user.full_name ? String(user.full_name).toLowerCase().trim() : null;
      const currentUserEmail = userEmail ? String(userEmail).toLowerCase().trim() : null;
      const currentUsername = username ? String(username).toLowerCase().trim() : null;
      
      const myAssignedTickets = (allTicketDetails || []).filter((ticket) => {
        const assignedTo = ticket._users_id_assign;
        if (!assignedTo) return false;
        
        const assignedToStr = String(assignedTo).toLowerCase().trim();
        return (
          (currentUserId && assignedToStr === currentUserId) ||
          (currentUserFullName && assignedToStr === currentUserFullName) ||
          (currentUserEmail && assignedToStr === currentUserEmail) ||
          (currentUsername && assignedToStr === currentUsername)
        );
      }).map((ticket) => ({
        ...ticket,
        requester_username: ticket.requester?.username || ticket.requester?.full_name || ticket.requester?.email || "Unknown",
      }));

      // Fetch Solman tickets
      const { data: allSolmanTickets } = await supabase
        .from("solman_tickets")
        .select("*")
        .gte("created_at", startDate.toISOString())
        .order("created_at", { ascending: false });

      // Fetch all users to map Solman requesters to usernames
      // requester_name in solman_tickets matches user_id in users table (both are names/strings)
      const { data: allUsers } = await supabase
        .from("users")
        .select("user_id, username, email, full_name ,glpi_id");

      // Create a map using user_id as the primary key (since requester_name matches user_id)
      // user_id is a name/string in the users table
      const userIdToUsernameMap = new Map();
      (allUsers || []).forEach((u) => {
        if (u.user_id) {
          // user_id is a name/string - use it as the key (both original and lowercase for flexibility)
          const userIdKey = String(u.user_id).trim();
          const userIdKeyLower = userIdKey.toLowerCase();
          // Store username - prefer username, fallback to full_name or user_id
          const username = u.username || u.full_name || u.user_id;
          userIdToUsernameMap.set(userIdKey, username);
          userIdToUsernameMap.set(userIdKeyLower, username);
        }
      });
      
      console.log("User ID to Username Map:", {
        mapSize: userIdToUsernameMap.size,
        sampleEntries: Array.from(userIdToUsernameMap.entries()).slice(0, 5),
      });

      // Filter Solman tickets by assigned_to matching current user
      // assigned_to references users.user_id (which is a name/string)
      // So we compare directly with user.user_id, and also check against full_name, email, username for flexibility
      const solmanTickets = (allSolmanTickets || []).filter((ticket) => {
        const assignedTo = ticket.assigned_to;
        if (!assignedTo) return false; // Skip unassigned tickets

        const assignedToStr = String(assignedTo).toLowerCase().trim();
        return (
          (currentUserId && assignedToStr === currentUserId) ||
          (currentUserFullName && assignedToStr === currentUserFullName) ||
          (currentUserEmail && assignedToStr === currentUserEmail) ||
          (currentUsername && assignedToStr === currentUsername)
        );
      });
      
      console.log("Solman tickets filtering:", {
        totalSolmanTickets: allSolmanTickets?.length || 0,
        filteredSolmanTickets: solmanTickets.length,
        currentUserId: currentUserId,
        currentUserFullName: currentUserFullName,
        currentUserEmail: currentUserEmail,
        currentUsername: currentUsername,
        sampleAssignedTo: allSolmanTickets?.[0]?.assigned_to,
      });

      // Normalize solman tickets with requester username
      // For Solman tickets: requester_name field contains a value that matches user_id in users table
      // We need to find the user where user_id = requester_name, then get their username
      const normalizedSolmanTickets = (solmanTickets || []).map((ticket) => {
        let requesterUsername = "Unknown";
        
        // Solman-specific logic: requester_name is stored as user_id value
        // Match requester_name directly with user_id in users table
        console.log(ticket);
        if (ticket.requester_name) {
          const requesterUserId = String(ticket.requester_userId_value).trim();
          
          // Direct lookup: find user where user_id exactly matches requester_name
          const requesterUser = (allUsers || []).find((u) => {
            const glpiID = String(u.glpi_id || "").trim();
            // Try exact match first (case-sensitive)
            if (glpiID === requesterUserId) {
              return true;
            }
            // Try case-insensitive match
            if (glpiID.toLowerCase() === requesterUserId.toLowerCase()) {
              return true;
            }
            return false;
          });
          
          if (requesterUser) {
            // Found the user - get their username
            requesterUsername = requesterUser.username || requesterUser.full_name || requesterUser.user_id || ticket.requester_name;
            console.log("Found requester user for Solman ticket:", {
              ticket_id: ticket.id,
              requester_name: ticket.requester_name,
              matched_user_id: requesterUser.user_id,
              username: requesterUsername,
            });
          } else {
            // No user found - log for debugging
            console.log("No user found for Solman requester_name:", {
              ticket_id: ticket.id,
              requester_name: ticket.requester_name,
              requester_userId_value: requesterUserId,
              sample_user_ids: (allUsers || []).slice(0, 10).map(u => u.user_id),
            });
            // Fallback: use requester_name as is
            requesterUsername = ticket.requester_name;
          }
        } else if (ticket.requester_email) {
          // Fallback: if requester_name is not available, try to match by email
          const matchingUser = (allUsers || []).find((u) => 
            String(u.email || "").toLowerCase().trim() === String(ticket.requester_email).toLowerCase().trim()
          );
          
          if (matchingUser) {
            requesterUsername = matchingUser.username || matchingUser.full_name || matchingUser.user_id || ticket.requester_email;
          } else {
            requesterUsername = ticket.requester_email;
          }
        }

        return {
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
          requester_username: requesterUsername,
        };
      });

      // Merge both ticket sources
      const allTickets = [
        ...(myAssignedTickets || []),
        ...(normalizedSolmanTickets || []),
      ];

      console.log("Tickets merge:", {
        glpiTickets: myAssignedTickets?.length || 0,
        solmanTickets: normalizedSolmanTickets?.length || 0,
        totalTickets: allTickets.length,
      });

      setMyTickets(allTickets);
    } catch (error) {
      console.error("Error fetching tickets:", error);
      setMyTickets([]);
    } finally {
      setLoading(false);
    }
  }, [user, timeRange]);

  useEffect(() => {
    if (mounted && user) {
      fetchTickets();
    }
  }, [mounted, user, timeRange, fetchTickets]);

  // Calculate statistics
  const statistics = useMemo(() => {
    const total = myTickets.length;
    const newTickets = myTickets.filter((t) => t.status_id === 1).length;
    const processing = myTickets.filter((t) => t.status_id === 2).length;
    const pending = myTickets.filter((t) => t.status_id === 4).length;
    const solved = myTickets.filter((t) => t.status_id === 5).length;
    const closed = myTickets.filter((t) => t.status_id === 6).length;
    const resolved = solved + closed;
    const openTickets = newTickets + processing + pending;
    const resolutionRate = total > 0 ? ((resolved / total) * 100).toFixed(1) : 0;

    // Status breakdown
    const statusBreakdown = {
      New: newTickets,
      Processing: processing,
      Pending: pending,
      Solved: solved,
      Closed: closed,
    };

    // Priority breakdown
    const priorityBreakdown = {
      "Very High": myTickets.filter((t) => (t.priority_id || 3) === 5).length,
      High: myTickets.filter((t) => (t.priority_id || 3) === 4).length,
      Medium: myTickets.filter((t) => (t.priority_id || 3) === 3).length,
      Low: myTickets.filter((t) => (t.priority_id || 3) === 2).length,
      "Very Low": myTickets.filter((t) => (t.priority_id || 3) === 1).length,
    };

    // Source breakdown
    const sourceBreakdown = {
      GLPI: myTickets.filter((t) => t.requesttypes_id === 8).length,
      Solman: myTickets.filter((t) => t.requesttypes_id === 9).length,
      Email: myTickets.filter((t) => t.requesttypes_id === 2).length,
      Chat: myTickets.filter((t) => t.requesttypes_id === 7).length,
      Other: myTickets.filter(
        (t) => ![2, 7, 8, 9].includes(t.requesttypes_id)
      ).length,
    };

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
      statusBreakdown,
      priorityBreakdown,
      sourceBreakdown,
    };
  }, [myTickets]);

  // Generate CSV content
  const generateCSV = () => {
    if (!includeOptions.ticketList) return null;

    const headers = [
      "Ticket ID",
      "Title",
      "Status",
      "Priority",
      "Source",
      "Requester",
      "Created At",
      "Updated At",
    ];

    const rows = myTickets.map((ticket) => [
      ticket.id,
      ticket.name || "Untitled",
      ticket.status_label || "Unknown",
      ticket.priority_label || "Medium",
      ticket.requesttypes_label || "Unknown",
      ticket.requester_username || "Unknown",
      new Date(ticket.created_at).toLocaleDateString(),
      new Date(ticket.updated_at || ticket.created_at).toLocaleDateString(),
    ]);

    const csvContent = [headers, ...rows]
      .map((row) => row.map((cell) => `"${cell}"`).join(","))
      .join("\n");

    return csvContent;
  };

  // Generate report and download
  const generateReport = async () => {
    setGenerating(true);
    try {
      if (reportFormat === "csv") {
        const csvContent = generateCSV();
        if (csvContent) {
          const blob = new Blob([csvContent], { type: "text/csv" });
          const url = URL.createObjectURL(blob);
          const a = document.createElement("a");
          a.href = url;
          a.download = `ticket-report-${new Date().toISOString().split("T")[0]}.csv`;
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
          URL.revokeObjectURL(url);
        }
      } else if (reportFormat === "pdf") {
        // Generate PDF report
        await generatePDFReport();
      }
    } catch (error) {
      console.error("Error generating report:", error);
      alert("Error generating report. Please try again.");
    } finally {
      setGenerating(false);
    }
  };

  // Generate PDF report using window.print() or html2pdf
  const generatePDFReport = async () => {
    // Create a temporary report HTML content
    const reportHTML = generateReportHTML();
    
    // Create a new window with the report content
    const printWindow = window.open("", "_blank");
    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Ticket Report</title>
          <style>
            body {
              font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
              padding: 40px;
              color: #333;
            }
            h1 { font-size: 24px; margin-bottom: 10px; }
            h2 { font-size: 18px; margin-top: 30px; margin-bottom: 15px; border-bottom: 2px solid #333; padding-bottom: 5px; }
            h3 { font-size: 16px; margin-top: 20px; margin-bottom: 10px; }
            table { width: 100%; border-collapse: collapse; margin: 20px 0; }
            th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
            th { background-color: #f2f2f2; font-weight: bold; }
            .stat-box { display: inline-block; margin: 10px 15px; padding: 15px; border: 1px solid #ddd; border-radius: 5px; }
            .stat-value { font-size: 24px; font-weight: bold; }
            .stat-label { font-size: 12px; color: #666; }
            .breakdown { margin: 15px 0; }
            .breakdown-item { margin: 8px 0; }
            @media print {
              body { padding: 20px; }
              @page { margin: 1cm; }
            }
          </style>
        </head>
        <body>
          ${reportHTML}
        </body>
      </html>
    `);
    printWindow.document.close();
    
    // Wait for content to load, then print
    setTimeout(() => {
      printWindow.print();
    }, 500);
  };

  // Generate HTML content for PDF report
  const generateReportHTML = () => {
    let html = `
      <h1>Ticket Report</h1>
      <p><strong>Generated:</strong> ${new Date().toLocaleString()}</p>
      <p><strong>Time Range:</strong> ${
        timeRange === "24h"
          ? "Last 24 Hours"
          : timeRange === "7d"
          ? "Last 7 Days"
          : timeRange === "30d"
          ? "Last 30 Days"
          : timeRange === "90d"
          ? "Last 90 Days"
          : "All Time"
      }</p>
      <p><strong>Generated By:</strong> ${user?.full_name || user?.email || "Unknown"}</p>
    `;

    if (includeOptions.statistics) {
      html += `
        <h2>Statistics Overview</h2>
        <div class="stat-box">
          <div class="stat-value">${statistics.total}</div>
          <div class="stat-label">Total Tickets</div>
        </div>
        <div class="stat-box">
          <div class="stat-value">${statistics.openTickets}</div>
          <div class="stat-label">Open Tickets</div>
        </div>
        <div class="stat-box">
          <div class="stat-value">${statistics.resolved}</div>
          <div class="stat-label">Resolved</div>
        </div>
        <div class="stat-box">
          <div class="stat-value">${statistics.resolutionRate}%</div>
          <div class="stat-label">Resolution Rate</div>
        </div>
        <div class="stat-box">
          <div class="stat-value">${statistics.newTickets}</div>
          <div class="stat-label">New</div>
        </div>
        <div class="stat-box">
          <div class="stat-value">${statistics.processing}</div>
          <div class="stat-label">Processing</div>
        </div>
        <div class="stat-box">
          <div class="stat-value">${statistics.pending}</div>
          <div class="stat-label">Pending</div>
        </div>
        <div class="stat-box">
          <div class="stat-value">${statistics.solved}</div>
          <div class="stat-label">Solved</div>
        </div>
        <div class="stat-box">
          <div class="stat-value">${statistics.closed}</div>
          <div class="stat-label">Closed</div>
        </div>
      `;
    }

    if (includeOptions.statusBreakdown) {
      html += `
        <h2>Status Breakdown</h2>
        <div class="breakdown">
          ${Object.entries(statistics.statusBreakdown)
            .map(
              ([status, count]) =>
                `<div class="breakdown-item"><strong>${status}:</strong> ${count}</div>`
            )
            .join("")}
        </div>
      `;
    }

    if (includeOptions.priorityBreakdown) {
      html += `
        <h2>Priority Breakdown</h2>
        <div class="breakdown">
          ${Object.entries(statistics.priorityBreakdown)
            .map(
              ([priority, count]) =>
                `<div class="breakdown-item"><strong>${priority}:</strong> ${count}</div>`
            )
            .join("")}
        </div>
      `;
    }

    if (includeOptions.sourceBreakdown) {
      html += `
        <h2>Source Breakdown</h2>
        <div class="breakdown">
          ${Object.entries(statistics.sourceBreakdown)
            .map(
              ([source, count]) =>
                `<div class="breakdown-item"><strong>${source}:</strong> ${count}</div>`
            )
            .join("")}
        </div>
      `;
    }

    if (includeOptions.ticketList) {
      html += `
        <h2>Ticket List</h2>
        <table>
          <thead>
            <tr>
              <th>Ticket ID</th>
              <th>Title</th>
              <th>Status</th>
              <th>Priority</th>
              <th>Source</th>
              <th>Requester</th>
              <th>Created At</th>
            </tr>
          </thead>
          <tbody>
            ${myTickets
              .map(
                (ticket) => `
              <tr>
                <td>#${ticket.id}</td>
                <td>${(ticket.name || "Untitled").substring(0, 50)}</td>
                <td>${ticket.status_label || "Unknown"}</td>
                <td>${ticket.priority_label || "Medium"}</td>
                <td>${ticket.requesttypes_label || "Unknown"}</td>
                <td>${ticket.requester_username || "Unknown"}</td>
                <td>${new Date(ticket.created_at).toLocaleDateString()}</td>
              </tr>
            `
              )
              .join("")}
          </tbody>
        </table>
      `;
    }

    return html;
  };

  const toggleIncludeOption = (option) => {
    setIncludeOptions((prev) => ({
      ...prev,
      [option]: !prev[option],
    }));
  };

  if (!mounted) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <div className="inline-block h-10 w-10 animate-spin rounded-full border-4 border-solid border-primary border-r-transparent"></div>
          <p className="mt-4 text-muted-foreground font-medium">
            Loading reports...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen bg-background flex flex-col overflow-hidden">
      {/* Header */}
      <div className="bg-card text-foreground border-b border-border shrink-0">
        <div className="flex items-center justify-between px-4 py-2 gap-4">
          <div className="flex items-center gap-3">
            <div className="text-lg font-semibold text-black uppercase tracking-wider">
              Reports
            </div>
          </div>
          <div className="flex items-center gap-2">
            <NotificationBell />
            <Button
              variant="outline"
              size="sm"
              onClick={() => router.push("/support")}
            >
              Back to Dashboard
            </Button>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 overflow-y-auto p-6">
        <div className="max-w-6xl mx-auto space-y-6">
          {/* Configuration Card */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Filter className="w-5 h-5" />
                Report Configuration
              </CardTitle>
              <CardDescription>
                Customize your report by selecting what data to include and the
                desired format
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Time Range */}
              <div className="space-y-2">
                <Label className="flex items-center gap-2">
                  <Calendar className="w-4 h-4" />
                  Time Range
                </Label>
                <Select value={timeRange} onValueChange={setTimeRange}>
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="24h">Last 24 Hours</SelectItem>
                    <SelectItem value="7d">Last 7 Days</SelectItem>
                    <SelectItem value="30d">Last 30 Days</SelectItem>
                    <SelectItem value="90d">Last 90 Days</SelectItem>
                    <SelectItem value="all">All Time</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Report Format */}
              <div className="space-y-2">
                <Label className="flex items-center gap-2">
                  <FileType className="w-4 h-4" />
                  Report Format
                </Label>
                <Select value={reportFormat} onValueChange={setReportFormat}>
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="pdf">PDF</SelectItem>
                    <SelectItem value="csv">CSV (Excel Compatible)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Include Options */}
              <div className="space-y-4">
                <Label className="text-base font-semibold">
                  What to Include in Report
                </Label>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="ticketList"
                      checked={includeOptions.ticketList}
                      onCheckedChange={() => toggleIncludeOption("ticketList")}
                    />
                    <Label
                      htmlFor="ticketList"
                      className="flex items-center gap-2 cursor-pointer"
                    >
                      <List className="w-4 h-4" />
                      Ticket List
                    </Label>
                  </div>

                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="statistics"
                      checked={includeOptions.statistics}
                      onCheckedChange={() => toggleIncludeOption("statistics")}
                    />
                    <Label
                      htmlFor="statistics"
                      className="flex items-center gap-2 cursor-pointer"
                    >
                      <BarChart3 className="w-4 h-4" />
                      Statistics Overview
                    </Label>
                  </div>

                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="statusBreakdown"
                      checked={includeOptions.statusBreakdown}
                      onCheckedChange={() =>
                        toggleIncludeOption("statusBreakdown")
                      }
                    />
                    <Label
                      htmlFor="statusBreakdown"
                      className="flex items-center gap-2 cursor-pointer"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      Status Breakdown
                    </Label>
                  </div>

                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="priorityBreakdown"
                      checked={includeOptions.priorityBreakdown}
                      onCheckedChange={() =>
                        toggleIncludeOption("priorityBreakdown")
                      }
                    />
                    <Label
                      htmlFor="priorityBreakdown"
                      className="flex items-center gap-2 cursor-pointer"
                    >
                      <AlertTriangle className="w-4 h-4" />
                      Priority Breakdown
                    </Label>
                  </div>

                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="sourceBreakdown"
                      checked={includeOptions.sourceBreakdown}
                      onCheckedChange={() =>
                        toggleIncludeOption("sourceBreakdown")
                      }
                    />
                    <Label
                      htmlFor="sourceBreakdown"
                      className="flex items-center gap-2 cursor-pointer"
                    >
                      <FileText className="w-4 h-4" />
                      Source Breakdown
                    </Label>
                  </div>
                </div>
              </div>

              {/* Preview Stats */}
              {loading ? (
                <div className="flex items-center justify-center py-4">
                  <Loader2 className="w-5 h-5 animate-spin text-primary" />
                  <span className="ml-2 text-sm text-muted-foreground">
                    Loading ticket data...
                  </span>
                </div>
              ) : (
                <div className="bg-muted/50 rounded-lg p-4">
                  <p className="text-sm font-medium mb-2">Report Preview:</p>
                  <p className="text-sm text-muted-foreground">
                    This report will include{" "}
                    <strong>{myTickets.length} tickets</strong> from the
                    selected time range.
                  </p>
                </div>
              )}

              {/* Generate Button */}
              <Button
                onClick={generateReport}
                disabled={generating || loading || myTickets.length === 0}
                className="w-full"
                size="lg"
              >
                {generating ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Generating Report...
                  </>
                ) : (
                  <>
                    <Download className="w-4 h-4 mr-2" />
                    Generate & Download Report
                  </>
                )}
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
