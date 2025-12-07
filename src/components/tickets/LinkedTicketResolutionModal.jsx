"use client";

import { useState } from "react";
import { X, CheckCircle, XCircle, AlertCircle } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

/**
 * Modal for linked tickets to accept or reject resolution from parent ticket
 */
export default function LinkedTicketResolutionModal({
  ticket,
  isOpen,
  onClose,
  onAction,
}) {
  const [action, setAction] = useState(null); // 'accept' or 'reject'
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  if (!isOpen || !ticket) return null;

  const resolutionSteps = ticket.provided_resolution_steps || "No resolution steps provided.";
  const parentTicketId = ticket.parent_ticket_id;
  const parentTicketType = ticket.parent_ticket_type;

  const handleAccept = async () => {
    setAction("accept");
    setSubmitting(true);
    setError(null);

    try {
      const ticketType = ticket.status_id !== undefined ? "glpi" : "solman";
      const response = await fetch("/api/tickets/linked", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ticket_id: ticket.id,
          ticket_type: ticketType,
          action: "accept",
          user_id: ticket._users_requester_id || ticket.requester_email,
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error || "Failed to accept resolution");
      }

      if (onAction) {
        onAction("accept", data.ticket);
      }
      onClose();
    } catch (err) {
      console.error("Error accepting resolution:", err);
      setError(err.message || "Failed to accept resolution. Please try again.");
    } finally {
      setSubmitting(false);
      setAction(null);
    }
  };

  const handleReject = async () => {
    setAction("reject");
    setSubmitting(true);
    setError(null);

    try {
      const ticketType = ticket.status_id !== undefined ? "glpi" : "solman";
      const response = await fetch("/api/tickets/linked", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ticket_id: ticket.id,
          ticket_type: ticketType,
          action: "reject",
          user_id: ticket._users_requester_id || ticket.requester_email,
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error || "Failed to reject resolution");
      }

      if (onAction) {
        onAction("reject", data.ticket);
      }
      onClose();
    } catch (err) {
      console.error("Error rejecting resolution:", err);
      setError(err.message || "Failed to reject resolution. Please try again.");
    } finally {
      setSubmitting(false);
      setAction(null);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50"
          />

          {/* Modal */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-card border rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-hidden flex flex-col">
              {/* Header */}
              <div className="flex items-center justify-between p-6 border-b">
                <div className="flex items-center gap-3">
                  <AlertCircle className="w-6 h-6 text-primary" />
                  <div>
                    <h2 className="text-xl font-semibold text-foreground">
                      Resolution Available for Linked Ticket
                    </h2>
                    <p className="text-sm text-muted-foreground mt-1">
                      Ticket #{ticket.id} is linked to parent ticket{" "}
                      {parentTicketType?.toUpperCase()}#{parentTicketId}
                    </p>
                  </div>
                </div>
                <button
                  onClick={onClose}
                  className="p-2 hover:bg-muted rounded-lg transition-colors cursor-pointer"
                  disabled={submitting}
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Content */}
              <div className="flex-1 overflow-y-auto p-6 space-y-4">
                <div className="bg-muted/50 rounded-lg p-4 border border-primary/20">
                  <h3 className="font-semibold text-foreground mb-2">
                    Resolution Steps from Parent Ticket
                  </h3>
                  <div className="text-sm text-foreground whitespace-pre-wrap">
                    {resolutionSteps}
                  </div>
                </div>

                <div className="bg-blue-50 dark:bg-blue-950/20 rounded-lg p-4 border border-blue-200 dark:border-blue-800">
                  <h4 className="font-semibold text-blue-900 dark:text-blue-100 mb-2 flex items-center gap-2">
                    <AlertCircle className="w-4 h-4" />
                    What happens next?
                  </h4>
                  <ul className="text-sm text-blue-800 dark:text-blue-200 space-y-1 list-disc list-inside">
                    <li>
                      <strong>Accept:</strong> Mark this ticket as solved and close it. The
                      resolution steps above will be applied.
                    </li>
                    <li>
                      <strong>Reject:</strong> Create this ticket officially and assign it to a
                      support team for further investigation.
                    </li>
                  </ul>
                </div>

                {error && (
                  <div className="bg-destructive/10 border border-destructive/20 rounded-lg p-4">
                    <p className="text-sm text-destructive">{error}</p>
                  </div>
                )}
              </div>

              {/* Footer */}
              <div className="flex items-center justify-end gap-3 p-6 border-t bg-muted/30">
                <button
                  onClick={onClose}
                  disabled={submitting}
                  className="px-4 py-2 text-sm font-medium text-foreground hover:bg-muted rounded-lg transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Cancel
                </button>
                <button
                  onClick={handleReject}
                  disabled={submitting || action === "accept"}
                  className="px-4 py-2 text-sm font-medium text-foreground bg-muted hover:bg-muted/80 rounded-lg transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                >
                  {action === "reject" ? (
                    <>
                      <div className="w-4 h-4 border-2 border-foreground border-t-transparent rounded-full animate-spin" />
                      Processing...
                    </>
                  ) : (
                    <>
                      <XCircle className="w-4 h-4" />
                      Reject & Create Ticket
                    </>
                  )}
                </button>
                <button
                  onClick={handleAccept}
                  disabled={submitting || action === "reject"}
                  className="px-4 py-2 text-sm font-medium text-white bg-primary hover:bg-primary/90 rounded-lg transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                >
                  {action === "accept" ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      Processing...
                    </>
                  ) : (
                    <>
                      <CheckCircle className="w-4 h-4" />
                      Accept & Close Ticket
                    </>
                  )}
                </button>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}

