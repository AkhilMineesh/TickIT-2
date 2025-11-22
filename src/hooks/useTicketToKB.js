"use client";

import { useState } from "react";
import CreateKBFromTicketModal from "@/components/knowledge-base/CreateKBFromTicketModal";

/**
 * Hook to handle KB article creation from resolved tickets
 * Usage:
 *   const { showKBModal, handleTicketUpdate, KBModal } = useTicketToKB();
 *   
 *   After updating a ticket:
 *   const response = await updateTicket(...);
 *   handleTicketUpdate(response);
 *   
 *   Then include <KBModal /> in your component JSX
 */
export function useTicketToKB() {
  const [showModal, setShowModal] = useState(false);
  const [ticketId, setTicketId] = useState(null);

  const handleTicketUpdate = (updateResponse) => {
    // Check if ticket was just resolved and should create KB article
    if (updateResponse?.shouldCreateKBArticle && updateResponse?.ticket?.id) {
      setTicketId(updateResponse.ticket.id);
      setShowModal(true);
    }
  };

  const handleClose = () => {
    setShowModal(false);
    setTicketId(null);
  };

  const handleSuccess = (article) => {
    // Optional: Show success notification or redirect
    console.log("KB Article created:", article);
    setShowModal(false);
    setTicketId(null);
  };

  const KBModal = () => (
    <CreateKBFromTicketModal
      ticketId={ticketId}
      isOpen={showModal}
      onClose={handleClose}
      onSuccess={handleSuccess}
    />
  );

  return {
    showKBModal: showModal,
    handleTicketUpdate,
    KBModal,
  };
}

