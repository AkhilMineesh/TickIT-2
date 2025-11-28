"use client";

import { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import EnhancedTicketDetail from "@/components/tickets/EnhancedTicketDetail";
import { supabase } from "@/lib/supabaseClient";
import { getUser } from "@/lib/auth";

export default function SupportTicketDetailPage() {
  const router = useRouter();
  const params = useParams();
  const ticketId = params?.id;
  const [ticket, setTicket] = useState(null);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState(null);

  useEffect(() => {
    setUser(getUser());
  }, []);

  useEffect(() => {
    if (!ticketId) {
      setLoading(false);
      return;
    }

    const fetchTicket = async () => {
      try {
        setLoading(true);
        const ticketIdNum = parseInt(ticketId);

        // Try to fetch from ticket_details first
        const { data: ticketDetailsData, error: ticketDetailsError } =
          await supabase
            .from("ticket_details")
            .select(
              `
              *,
              users: _users_requester_id ( user_id, username, full_name, email )
            `
            )
            .eq("id", ticketIdNum)
            .single();

        if (!ticketDetailsError && ticketDetailsData) {
          setTicket({
            ...ticketDetailsData,
            _is_solman: false,
          });
          setLoading(false);
          return;
        }

        // If not found in ticket_details, try solman_tickets
        const { data: solmanData, error: solmanError } = await supabase
          .from("solman_tickets")
          .select("*")
          .eq("id", ticketIdNum)
          .single();

        if (!solmanError && solmanData) {
          // Fetch requester username from users table (requester_name matches user_id)
          let requesterUsername = null;
          if (solmanData.requester_name) {
            // Try exact match first
            let { data: requesterUser } = await supabase
              .from("users")
              .select("user_id, username, full_name, email")
              .eq("user_id", solmanData.requester_name)
              .maybeSingle();
            
            // If no exact match, try case-insensitive match
            if (!requesterUser) {
              const allUsersResult = await supabase
                .from("users")
                .select("user_id, username, full_name, email");
              
              if (allUsersResult.data) {
                requesterUser = allUsersResult.data.find(
                  (u) => String(u.user_id || "").toLowerCase().trim() === 
                         String(solmanData.requester_name).toLowerCase().trim()
                );
              }
            }
            
            if (requesterUser) {
              requesterUsername = requesterUser.username || requesterUser.full_name || requesterUser.user_id;
            }
          }

          // Normalize solman ticket
          const statusMap = {
            New: { id: 1, label: "New" },
            Processing: { id: 2, label: "Processing (assigned)" },
            Pending: { id: 4, label: "Pending" },
            Solved: { id: 5, label: "Solved" },
            Closed: { id: 6, label: "Closed" },
          };
          const statusInfo = statusMap[solmanData.status] || {
            id: 1,
            label: "New",
          };

          const priorityMap = {
            "Very High": { id: 5, label: "Very High" },
            High: { id: 4, label: "High" },
            Medium: { id: 3, label: "Medium" },
            Low: { id: 2, label: "Low" },
            "Very Low": { id: 1, label: "Very Low" },
          };
          const priorityInfo = priorityMap[solmanData.priority] || {
            id: 3,
            label: "Medium",
          };

          const normalizedTicket = {
            ...solmanData,
            id: solmanData.id,
            name: solmanData.title,
            content: solmanData.description,
            status_id: statusInfo.id,
            status_label: statusInfo.label,
            requesttypes_id: 9,
            requesttypes_label: "Solman",
            priority_id: priorityInfo.id,
            priority_label: priorityInfo.label,
            itilcategory_label:
              solmanData.category ||
              solmanData.incident_type ||
              "Uncategorized",
            _is_solman: true,
            users: solmanData.requester_name
              ? {
                  user_id: solmanData.requester_name,
                  username: requesterUsername || solmanData.requester_name,
                  full_name: solmanData.requester_name,
                  email: solmanData.requester_email,
                }
              : null,
          };

          setTicket(normalizedTicket);
          setLoading(false);
          return;
        }

        // If ticket not found
        setLoading(false);
      } catch (error) {
        console.error("Error fetching ticket:", error);
        setLoading(false);
      }
    };

    fetchTicket();
  }, [ticketId]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading ticket...</p>
        </div>
      </div>
    );
  }

  const handleClose = () => {
    router.push("/support/my-tickets");
  };

  if (!ticket) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-center">
          <p className="text-lg font-semibold text-foreground mb-2">Ticket not found</p>
          <p className="text-muted-foreground mb-4">The ticket you're looking for doesn't exist.</p>
          <button
            onClick={handleClose}
            className="px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90"
          >
            Back to My Tickets
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-1 flex-col overflow-hidden">
      <div className="flex flex-1 flex-col overflow-auto">
        <EnhancedTicketDetail
          ticket={ticket}
          user={user}
          onClose={handleClose}
          isFullPage={true}
        />
      </div>
    </div>
  );
}

