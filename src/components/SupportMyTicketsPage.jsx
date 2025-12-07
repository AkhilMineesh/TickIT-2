"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import { useRouter, usePathname } from "next/navigation";
import { motion } from "framer-motion";
import {
  Ticket,
  Search,
  Mail,
  MessageSquare,
  Globe,
  Activity,
  CheckCircle2,
  AlertCircle,
  CircleDot,
  Calendar,
  Clock,
  RefreshCw,
  X,
  User,
} from "lucide-react";
import { supabase } from "@/lib/supabaseClient";
import { getUser } from "@/lib/auth";
import NotificationBell from "./NotificationBell";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "./ui/select";

const getStatusIcon = (statusId) => {
  const icons = {
    1: AlertCircle,
    2: Clock,
    4: AlertCircle,
    5: CheckCircle2,
    6: CheckCircle2,
  };
  return icons[statusId] || Ticket;
};

const getStatusColor = (statusId) => {
  const colors = {
    1: "bg-blue-100 text-blue-700 border-blue-200",
    2: "bg-amber-100 text-amber-700 border-amber-200",
    4: "bg-orange-100 text-orange-700 border-orange-200",
    5: "bg-green-100 text-green-700 border-green-200",
    6: "bg-gray-100 text-gray-700 border-gray-200",
  };
  return colors[statusId] || "bg-gray-100 text-gray-700 border-gray-200";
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

const getSourceIcon = (requesttypesId) => {
  const icons = {
    2: Mail,
    7: MessageSquare,
    8: Globe,
    9: Activity,
  };
  return icons[requesttypesId] || Ticket;
};

export default function SupportMyTicketsPage() {
  const router = useRouter();
  const pathname = usePathname();
  const [user, setUser] = useState(null);
  const [myTickets, setMyTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterStatus, setFilterStatus] = useState("all");
  const [filterSource, setFilterSource] = useState("all");
  const [filterDateRange, setFilterDateRange] = useState("all");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const currentUser = getUser();
    setUser(currentUser);
  }, []);

  // Fetch my assigned tickets - same logic as dashboard
  const fetchTickets = useCallback(async () => {
    if (!user) return;

    try {
      setLoading(true);

      const userId = user.user_id;
      const userEmail = user.email;
      const username = user.username;

      // Fetch all users to create a lookup map for usernames
      const { data: allUsers } = await supabase
        .from("users")
        .select("glpi_id, user_id, username, email, full_name");

      // Create maps for quick lookup:
      // 1. glpi_id -> username (for GLPI ticket requesters)
      // 2. user_id -> username (for Solman ticket requesters)
      const glpiIdToUsernameMap = new Map();
      const userIdToUsernameMap = new Map();
      (allUsers || []).forEach((u) => {
        if (u.glpi_id) {
          // Store with both string and numeric keys for flexible lookup
          const glpiIdStr = String(u.glpi_id);
          glpiIdToUsernameMap.set(glpiIdStr.toLowerCase(), {
            username: u.username,
            full_name: u.full_name,
            email: u.email,
          });
          // Also store with numeric key if it's a number
          if (!isNaN(u.glpi_id)) {
            glpiIdToUsernameMap.set(String(Number(u.glpi_id)), {
              username: u.username,
              full_name: u.full_name,
              email: u.email,
            });
          }
        }
        if (u.user_id) {
          userIdToUsernameMap.set(String(u.user_id).toLowerCase(), {
            username: u.username,
            full_name: u.full_name,
            email: u.email,
          });
        }
      });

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

      // Filter tickets assigned to this user and enrich with requester username
      const myAssignedTickets = (allTicketDetails || []).filter((ticket) => {
        const assignedTo = ticket._users_id_assign;
        const assignedToStr = String(assignedTo || "");
        return (
          assignedToStr === String(userId) ||
          assignedToStr === String(userEmail) ||
          assignedToStr === String(username)
        );
      }).map((ticket) => {
        // Enrich ticket with requester username if available
        // For GLPI tickets: _users_requester_id matches glpi_id in users table
        if (ticket._users_requester_id) {
          // Try multiple lookup strategies
          const glpiIdStr = String(ticket._users_requester_id);
          let requesterInfo = glpiIdToUsernameMap.get(glpiIdStr.toLowerCase());
          
          // If not found, try with numeric value
          if (!requesterInfo && !isNaN(ticket._users_requester_id)) {
            requesterInfo = glpiIdToUsernameMap.get(String(Number(ticket._users_requester_id)));
          }
          
          // If not found, try direct string match
          if (!requesterInfo) {
            requesterInfo = glpiIdToUsernameMap.get(glpiIdStr);
          }
          
          if (requesterInfo) {
            return {
              ...ticket,
              users: {
                username: requesterInfo.username,
                full_name: requesterInfo.full_name,
                email: requesterInfo.email,
              },
              _users_requester_label: requesterInfo.username || requesterInfo.full_name || requesterInfo.email || "Unknown",
            };
          }
        }
        // Don't show GLPI ID - return ticket without requester label if not found
        return {
          ...ticket,
          _users_requester_label: null, // Set to null so it won't display
        };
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
      const normalizedSolmanTickets = (solmanTickets || []).map((ticket) => {
        // For Solman tickets: requester_name might match user_id or GLPI ID
        let requesterInfo = null;
        if (ticket.requester_name) {
          // Try user_id lookup first
          requesterInfo = userIdToUsernameMap.get(
            String(ticket.requester_name).toLowerCase()
          );
          
          // If not found, try GLPI ID lookup (requester_name might be a GLPI ID)
          if (!requesterInfo) {
            const requesterNameStr = String(ticket.requester_name);
            requesterInfo = glpiIdToUsernameMap.get(requesterNameStr.toLowerCase());
            
            // Try numeric match if it's a number
            if (!requesterInfo && !isNaN(ticket.requester_name)) {
              requesterInfo = glpiIdToUsernameMap.get(String(Number(ticket.requester_name)));
            }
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
          _users_requester_label: requesterInfo
            ? requesterInfo.username || requesterInfo.full_name || requesterInfo.email || null
            : // Only use requester_email if it's not a numeric GLPI ID
            (ticket.requester_email && !String(ticket.requester_email).match(/^\d+$/))
            ? ticket.requester_email
            : null,
          users: requesterInfo
            ? {
                username: requesterInfo.username,
                full_name: requesterInfo.full_name,
                email: requesterInfo.email || ticket.requester_email || null,
              }
            : null,
        };
      });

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
    } catch (error) {
      console.error("Error fetching tickets:", error);
      setMyTickets([]);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (mounted && user) {
      fetchTickets();

      // Set up real-time subscription for solman_tickets
      // Listen to all changes and refresh (fetchTickets will filter by assignment)
      if (supabase) {
        const solmanSubscription = supabase
          .channel(`solman-tickets-my-tickets-${user.user_id}`)
          .on(
            "postgres_changes",
            {
              event: "*",
              schema: "public",
              table: "solman_tickets",
            },
            (payload) => {
              console.log("Solman ticket updated (real-time in My Tickets):", payload);
              // Debounce: wait a bit before fetching
              setTimeout(() => {
                fetchTickets();
              }, 1000);
            }
          )
          .subscribe();

        // Set up real-time subscription for ticket_details
        const ticketDetailsSubscription = supabase
          .channel(`ticket-details-my-tickets-${user.user_id}`)
          .on(
            "postgres_changes",
            {
              event: "*",
              schema: "public",
              table: "ticket_details",
            },
            (payload) => {
              console.log("Ticket details updated (real-time in My Tickets):", payload);
              // Debounce: wait a bit before fetching
              setTimeout(() => {
                fetchTickets();
              }, 1000);
            }
          )
          .subscribe();

        // Cleanup subscriptions on unmount
        return () => {
          supabase.removeChannel(solmanSubscription);
          supabase.removeChannel(ticketDetailsSubscription);
        };
      }
    }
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

  const getCurrentPageTitle = () => {
    return "My Tickets";
  };

  if (!mounted) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <div className="inline-block h-10 w-10 animate-spin rounded-full border-4 border-solid border-primary border-r-transparent"></div>
          <p className="mt-4 text-muted-foreground font-medium">
            Loading tickets...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full bg-background flex flex-col overflow-hidden">
      <div className="bg-card text-foreground border-b border-border shrink-0">
        <div className="flex items-center justify-between px-4 py-2 gap-4">
          <div className="flex items-center gap-3">
            <div className="text-lg font-semibold text-black uppercase tracking-wider">
              My Tickets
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
                className={`w-3 h-3 mr-2 ${loading ? "animate-spin" : ""}`}
              />
              Refresh
            </Button>
            {user?.user_id && <NotificationBell userId={user.user_id} />}
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-hidden flex flex-col" style={{ minHeight: 0 }}>
        {/* Filters */}
        <Card className="rounded-none border-x-0 border-t-0 shadow-none shrink-0">
          <CardContent className="pt-4 pb-3">
            <div className="flex flex-col lg:flex-row gap-3">
              <div className="flex-1">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    type="text"
                    placeholder="Search tickets..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10"
                  />
                  {searchTerm && (
                    <Button
                      variant="ghost"
                      size="icon"
                      className="absolute right-1 top-1/2 transform -translate-y-1/2 h-6 w-6"
                      onClick={() => setSearchTerm("")}
                    >
                      <X className="h-3 w-3" />
                    </Button>
                  )}
                </div>
              </div>
              <div className="flex gap-2">
                <Select
                  value={filterDateRange}
                  onValueChange={setFilterDateRange}
                >
                  <SelectTrigger className="w-[140px]">
                    <SelectValue placeholder="Time Range" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Time</SelectItem>
                    <SelectItem value="24h">Last 24h</SelectItem>
                    <SelectItem value="7days">Last 7 days</SelectItem>
                    <SelectItem value="30days">Last 30 days</SelectItem>
                  </SelectContent>
                </Select>
                <Select value={filterStatus} onValueChange={setFilterStatus}>
                  <SelectTrigger className="w-[140px]">
                    <SelectValue placeholder="Status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Status</SelectItem>
                    <SelectItem value="new">New</SelectItem>
                    <SelectItem value="processing">Processing</SelectItem>
                    <SelectItem value="pending">Pending</SelectItem>
                    <SelectItem value="solved">Solved</SelectItem>
                    <SelectItem value="closed">Closed</SelectItem>
                  </SelectContent>
                </Select>
                <Select value={filterSource} onValueChange={setFilterSource}>
                  <SelectTrigger className="w-[140px]">
                    <SelectValue placeholder="Source" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Sources</SelectItem>
                    <SelectItem value="chat">Chat</SelectItem>
                    <SelectItem value="email">Email</SelectItem>
                    <SelectItem value="glpi">GLPI</SelectItem>
                    <SelectItem value="solman">Solman</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Tickets List */}
        <div className="flex-1 overflow-y-auto">
          {loading ? (
            <div className="flex h-full items-center justify-center">
              <RefreshCw className="w-8 h-8 animate-spin text-muted-foreground" />
            </div>
          ) : filteredTickets.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center p-8">
              <Ticket className="w-12 h-12 text-muted-foreground mb-3" />
              <p className="text-sm font-medium text-foreground mb-1">
                {myTickets.length === 0
                  ? "No tickets assigned yet"
                  : "No tickets match your filters"}
              </p>
              <p className="text-xs text-muted-foreground">
                {myTickets.length === 0
                  ? "Tickets assigned to you will appear here"
                  : "Try adjusting your search or filters"}
              </p>
            </div>
          ) : (
            <div className="divide-y divide-border">
              {filteredTickets.map((ticket, index) => {
                const StatusIcon = getStatusIcon(ticket.status_id);
                const SourceIcon = getSourceIcon(ticket.requesttypes_id);
                const priorityId = ticket.priority_id || 3;
                const priorityLabel = getPriorityLabel(priorityId);
                const created = ticket.created_at
                  ? new Date(ticket.created_at).toLocaleDateString("en-US", {
                    month: "short",
                    day: "numeric",
                    year: "numeric",
                  })
                  : "N/A";

                return (
                  <motion.div
                    key={ticket.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.02 }}
                    onClick={() =>
                      router.push(`/support/my-tickets/${ticket.id}`)
                    }
                    className="p-4 hover:bg-accent cursor-pointer transition-colors"
                  >
                    <div className="flex items-start justify-between gap-3 mb-2">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="text-sm font-semibold text-foreground">
                            #{ticket.id}
                          </span>
                          <Badge
                            variant="outline"
                            className={`${getStatusColor(
                              ticket.status_id
                            )} text-xs`}
                          >
                            <StatusIcon className="w-3 h-3 mr-1" />
                            {ticket.status_label || "Unknown"}
                          </Badge>
                          <Badge
                            variant="outline"
                            className="bg-muted text-muted-foreground border-border text-xs"
                          >
                            <SourceIcon className="w-3 h-3 mr-1" />
                            {ticket.requesttypes_label || "Source"}
                          </Badge>
                        </div>
                        <p className="text-sm text-foreground font-medium line-clamp-1 mb-1">
                          {ticket.name || ticket.title || "Untitled Ticket"}
                        </p>
                        <p className="text-xs text-muted-foreground line-clamp-2">
                          {ticket.issue_description ||
                            ticket.content ||
                            ticket.description ||
                            "No description"}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3 text-xs text-muted-foreground mt-2">
                      <span className="inline-flex items-center gap-1">
                        <CircleDot className="w-3 h-3" />
                        {priorityLabel}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="w-3 h-3" />
                        {created}
                      </span>
                      {ticket.users?.username && (
                        <span className="inline-flex items-center gap-1">
                          <User className="w-3 h-3" />
                          {ticket.users.username}
                        </span>
                      )}
                      {!ticket.users?.username && ticket._users_requester_label && 
                       !String(ticket._users_requester_label).match(/^\d+$/) && (
                        <span className="inline-flex items-center gap-1">
                          <User className="w-3 h-3" />
                          {ticket._users_requester_label}
                        </span>
                      )}
                    </div>
                  </motion.div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer with count */}
        <div className="border-t border-border px-4 py-2 bg-card shrink-0">
          <p className="text-xs text-muted-foreground text-center">
            Showing {filteredTickets.length} of {myTickets.length} tickets
          </p>
        </div>
      </div>
    </div>
  );
}
