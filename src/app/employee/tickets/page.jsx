"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import { RefreshCw, Search } from "lucide-react";
import { supabase } from "@/lib/supabaseClient";
import { getUser } from "@/lib/auth";
import TicketCardGrid from "@/components/tickets/TicketCardGrid";

export default function EmployeeTicketsPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [tickets, setTickets] = useState([]);
  const [filteredTickets, setFilteredTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState(null);
  const [mounted, setMounted] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    setMounted(true);
    const currentUser = getUser();
    setUser(currentUser);
  }, []);

  const fetchTickets = useCallback(async () => {
    const currentUser = getUser();
    if (!currentUser) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);

      const userGlpiId = currentUser.glpi_id;
      const userEmail = currentUser.email?.toLowerCase() || "";
      const userName = currentUser.full_name || currentUser.username || "";

      // Fetch tickets from ticket_details table
      const { data: ticketDetailsData, error: fetchError } = await supabase
        .from("ticket_details")
        .select(
          `
          *,
          users: _users_requester_id (
            user_id,
            username,
            email,
            full_name
          )
        `
        )
        .eq("_users_requester_id", userGlpiId)
        .order("created_at", { ascending: false });

      if (fetchError) {
        console.error("Supabase error fetching ticket_details:", fetchError);
      }

      // Fetch Solman tickets
      const { data: solmanTicketsData, error: solmanError } = await supabase
        .from("solman_tickets")
        .select("*")
        .order("created_at", { ascending: false });

      if (solmanError) {
        console.error("Error fetching solman_tickets:", solmanError);
      }

      // Filter Solman tickets by requester
      const userSolmanTickets = (solmanTicketsData || []).filter((ticket) => {
        const ticketRequesterEmail = (
          ticket.requester_email || ""
        ).toLowerCase();
        const ticketRequesterName = (ticket.requester_name || "").toLowerCase();
        return (
          (userEmail && ticketRequesterEmail === userEmail) ||
          (userName && ticketRequesterName === userName.toLowerCase())
        );
      });

      // Normalize Solman tickets
      const normalizedSolmanTickets = userSolmanTickets.map((ticket) => ({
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
          ticket.priority === "Very High" || ticket.priority === "Critical"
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
        itilcategory_label:
          ticket.category || ticket.incident_type || "Uncategorized",
        _users_id_assign: ticket.assigned_to,
        _users_requester_id: null,
        _users_requester_label:
          ticket.requester_name || ticket.requester_email || "Unknown",
        users:
          ticket.requester_name || ticket.requester_email
            ? {
                full_name: ticket.requester_name || ticket.requester_email,
                email: ticket.requester_email || null,
              }
            : null,
        _source: "solman",
        _is_solman: true,
      }));

      // Merge both ticket sources
      const allTickets = [
        ...(ticketDetailsData || []),
        ...normalizedSolmanTickets,
      ];

      // Sort by created_at (most recent first)
      allTickets.sort((a, b) => {
        const dateA = new Date(a.created_at);
        const dateB = new Date(b.created_at);
        return dateB - dateA;
      });

      setTickets(allTickets);
      setFilteredTickets(allTickets);
    } catch (error) {
      console.error("Error fetching tickets:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (mounted && user) {
      fetchTickets();
    }
  }, [mounted, user, fetchTickets]);

  // Filter tickets based on status query parameter and search
  useEffect(() => {
    const statusFilter = searchParams.get("status");
    let filtered = [...tickets];

    // Apply status filter
    if (statusFilter) {
      filtered = filtered.filter((ticket) => {
        const ticketStatus = ticket.status_label || ticket.status || "";
        const normalizedStatus = ticketStatus.toLowerCase().trim();
        const normalizedFilter = statusFilter.toLowerCase().trim();

        if (normalizedFilter === "new") {
          return normalizedStatus === "new" || ticket.status_id === 1;
        } else if (normalizedFilter === "in progress") {
          return (
            normalizedStatus.includes("progress") ||
            normalizedStatus.includes("processing") ||
            normalizedStatus.includes("assigned") ||
            ticket.status_id === 2
          );
        } else if (normalizedFilter === "pending") {
          return normalizedStatus === "pending" || ticket.status_id === 4;
        } else if (normalizedFilter === "solved") {
          return (
            normalizedStatus === "solved" ||
            normalizedStatus === "resolved" ||
            ticket.status_id === 5
          );
        } else if (normalizedFilter === "closed") {
          return normalizedStatus === "closed" || ticket.status_id === 6;
        }

        return ticketStatus === statusFilter;
      });
    }

    // Apply search filter
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(
        (ticket) =>
          ticket.name?.toLowerCase().includes(query) ||
          ticket.title?.toLowerCase().includes(query) ||
          ticket.itilcategory_label?.toLowerCase().includes(query) ||
          ticket.category?.toLowerCase().includes(query) ||
          ticket.content?.toLowerCase().includes(query) ||
          ticket.description?.toLowerCase().includes(query)
      );
    }

    setFilteredTickets(filtered);
  }, [tickets, searchParams, searchQuery]);

  const handleTicketClick = (ticket) => {
    router.push(`/employee/tickets/${ticket.id}`);
  };

  const statusFilter = searchParams.get("status");
  const getStatusDisplayName = () => {
    if (!statusFilter) return "All Tickets";
    return statusFilter;
  };

  if (!mounted || loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
          <p className="mt-2 text-gray-500">Loading tickets...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-1 flex-col p-6 gap-6 overflow-hidden bg-gradient-to-br from-gray-50 to-white min-h-screen">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">My Tickets</h1>
          <p className="text-gray-600 text-sm">
            {statusFilter
              ? `Viewing tickets with status: ${getStatusDisplayName()}`
              : "View all your support tickets"}
          </p>
        </div>
        <div className="flex items-center gap-3">
          {/* Search Input */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search tickets..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 pr-4 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
            />
          </div>
          <button
            onClick={fetchTickets}
            disabled={loading}
            className="px-4 py-2 bg-white border border-gray-200 hover:bg-gray-50 text-gray-700 rounded-xl transition-all text-sm font-semibold flex items-center gap-2 shadow-sm hover:shadow-md"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>
        </div>
      </div>

      {/* Tickets Grid */}
      <div className="flex-1 overflow-y-auto">
        <TicketCardGrid
          tickets={filteredTickets}
          loading={loading}
          onTicketClick={handleTicketClick}
          emptyMessage="No tickets found"
        />
      </div>
    </div>
  );
}
