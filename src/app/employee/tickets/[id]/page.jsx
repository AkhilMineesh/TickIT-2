"use client";

import { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import EnhancedTicketDetail from "@/components/tickets/EnhancedTicketDetail";
import LinkedTicketResolutionModal from "@/components/tickets/LinkedTicketResolutionModal";
import { supabase } from "@/lib/supabaseClient";
import { getUser } from "@/lib/auth";

export default function EmployeeTicketDetailPage() {
  const router = useRouter();
  const params = useParams();
  const ticketId = params?.id;
  const [ticket, setTicket] = useState(null);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState(null);
  const [showLinkedResolutionModal, setShowLinkedResolutionModal] = useState(false);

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
              users: _users_requester_id ( full_name, email )
            `
            )
            .eq("id", ticketIdNum)
            .single();

        if (!ticketDetailsError && ticketDetailsData) {
          const ticketData = {
            ...ticketDetailsData,
            _is_solman: false,
          };
          setTicket(ticketData);
          
          // Show linked resolution modal if ticket is linked and has resolution provided
          if (
            ticketData.is_linked &&
            ticketData.linked_ticket_status === "resolution_provided" &&
            ticketData.provided_resolution_steps
          ) {
            setShowLinkedResolutionModal(true);
          }
          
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
            requesttypes_id: 8,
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
                  full_name: solmanData.requester_name,
                  email: solmanData.requester_email,
                }
              : null,
          };

          setTicket(normalizedTicket);
        } else {
          console.error("Ticket not found:", ticketId);
        }
      } catch (error) {
        console.error("Error fetching ticket:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchTicket();
  }, [ticketId]);

  const handleClose = () => {
    router.push("/employee/tickets");
  };

  const handleLinkedTicketAction = (action, updatedTicket) => {
    setShowLinkedResolutionModal(false);
    // Refresh ticket data
    if (updatedTicket) {
      setTicket(updatedTicket);
    } else {
      // Refetch ticket
      const ticketIdNum = parseInt(ticketId);
      if (ticket?._is_solman) {
        supabase
          .from("solman_tickets")
          .select("*")
          .eq("id", ticketIdNum)
          .single()
          .then(({ data, error }) => {
            if (!error && data) {
              setTicket({ ...data, _is_solman: true });
            }
          });
      } else {
        supabase
          .from("ticket_details")
          .select("*")
          .eq("id", ticketIdNum)
          .single()
          .then(({ data, error }) => {
            if (!error && data) {
              setTicket({ ...data, _is_solman: false });
            }
          });
      }
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
          <p className="mt-2 text-gray-500">Loading ticket...</p>
        </div>
      </div>
    );
  }

  if (!ticket) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <p className="text-gray-500">Ticket not found</p>
          <button
            onClick={handleClose}
            className="mt-4 px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600"
          >
            Go Back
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
          onClose={handleClose}
          isFullPage={true}
        />
      </div>
      
      {/* Linked Ticket Resolution Modal */}
      {ticket && (
        <LinkedTicketResolutionModal
          ticket={ticket}
          isOpen={showLinkedResolutionModal}
          onClose={() => setShowLinkedResolutionModal(false)}
          onAction={handleLinkedTicketAction}
        />
      )}
    </div>
  );
}
