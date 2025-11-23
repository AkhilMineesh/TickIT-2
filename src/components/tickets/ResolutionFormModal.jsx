"use client";

import { useState } from "react";
import { X, CheckCircle, AlertCircle, FileText } from "lucide-react";
import { getUser } from "@/lib/auth";

/**
 * ResolutionFormModal Component
 *
 * Allows support employees and admins to resolve tickets with resolution notes
 *
 * Props:
 * - ticket: Ticket object
 * - isOpen: Whether modal is open
 * - onClose: Callback to close modal
 * - onSuccess: Callback when resolution succeeds (receives updatedTicket)
 * - onCreateKB: Optional callback to create KB article from resolution
 * - ticketSource: Source of ticket (GLPI, solman, etc.)
 */
export default function ResolutionFormModal({
  ticket,
  isOpen,
  onClose,
  onSuccess,
  onCreateKB,
  ticketSource = "GLPI",
}) {
  const currentUser = getUser();
  const [resolutionNotes, setResolutionNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [createKB, setCreateKB] = useState(false);

  // Reset form when modal closes
  const handleClose = () => {
    setResolutionNotes("");
    setError(null);
    setCreateKB(false);
    onClose();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!resolutionNotes.trim()) {
      setError("Please provide resolution notes");
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      // Determine if this is a Solman ticket
      // Check multiple indicators: source prop, _source field, or solman-specific fields
      const isSolmanTicket =
        ticketSource === "solman" ||
        ticket?._source === "solman" ||
        ticket?.system_id !== undefined ||
        ticket?.component !== undefined ||
        (ticket?.status && !ticket?.status_id); // Solman uses status string, GLPI uses status_id

      console.log("ResolutionFormModal: Ticket source detection", {
        ticketId: ticket.id,
        ticketSource,
        _source: ticket?._source,
        isSolmanTicket,
        hasSystemId: ticket?.system_id !== undefined,
        hasComponent: ticket?.component !== undefined,
      });

      let apiEndpoint;
      let requestBody;
      let method;
      let response;
      let data;

      // Try Solman endpoint first if it looks like a Solman ticket
      if (isSolmanTicket) {
        apiEndpoint = `/api/solman/tickets/${ticket.id}`;
        method = "PUT";
        requestBody = {
          status: "Solved",
          resolution_notes: resolutionNotes.trim(),
          resolution: resolutionNotes.trim(),
        };

        response = await fetch(apiEndpoint, {
          method,
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(requestBody),
        });

        data = await response.json();

        // If Solman endpoint fails with 404, try GLPI endpoint as fallback
        if (response.status === 404) {
          console.log(
            `Ticket ${ticket.id} not found in solman_tickets, trying GLPI endpoint...`
          );
          // Fall through to GLPI endpoint
        } else if (!response.ok || !data.success) {
          const errorMessage =
            data.error || data.details || "Failed to resolve ticket";
          throw new Error(errorMessage);
        }
      }

      // Use GLPI endpoint if not Solman or if Solman endpoint returned 404
      if (!isSolmanTicket || (response && response.status === 404)) {
        apiEndpoint = "/api/tickets/update-status";
        method = "POST";
        requestBody = {
          ticket_id: ticket.id,
          status_id: 5, // Solved
          user_id: currentUser?.user_id,
          resolution_notes: resolutionNotes.trim(),
        };

        response = await fetch(apiEndpoint, {
          method,
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(requestBody),
        });

        data = await response.json();

        if (!response.ok || !data.success) {
          const errorMessage =
            data.error || data.details || "Failed to resolve ticket";
          console.error("ResolutionFormModal: GLPI endpoint error", {
            status: response.status,
            error: errorMessage,
            data,
          });
          throw new Error(errorMessage);
        }
      }

      // Prepare updated ticket object
      // Handle different response structures from Solman vs GLPI
      const updatedTicketData = data.ticket || data;
      const updatedTicket = {
        ...ticket,
        ...updatedTicketData,
        status: "Solved",
        status_id: 5,
        status_label: "Solved",
        resolution_notes: resolutionNotes.trim(),
        resolution: resolutionNotes.trim(),
        resolved_at: new Date().toISOString(),
      };

      // If user wants to create KB article, call onCreateKB callback
      if (createKB && onCreateKB) {
        onCreateKB(updatedTicket, resolutionNotes.trim());
      }

      // Call onSuccess callback
      if (onSuccess) {
        onSuccess(updatedTicket);
      }

      handleClose();
    } catch (err) {
      console.error("Error resolving ticket:", err);
      setError(err.message || "Failed to resolve ticket. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  if (!isOpen || !ticket) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-10 p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="bg-gradient-to-r from-green-600 to-emerald-600 text-white p-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <CheckCircle className="w-6 h-6" />
            <div>
              <h2 className="text-2xl font-bold">Resolve Ticket</h2>
              <p className="text-green-100 text-sm mt-1">
                Ticket #{ticket.id}: {ticket.name?.substring(0, 50)}
                {ticket.name?.length > 50 ? "..." : ""}
              </p>
            </div>
          </div>
          <button
            onClick={handleClose}
            className="p-2 hover:bg-white/20 rounded-lg transition-colors"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6">
          {error && (
            <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
              <div className="flex-1">
                <p className="text-red-800 font-medium">Error</p>
                <p className="text-red-600 text-sm">{error}</p>
              </div>
            </div>
          )}

          <div className="space-y-6">
            {/* Resolution Notes */}
            <div>
              <label
                htmlFor="resolution_notes"
                className="block text-sm font-semibold text-gray-700 mb-2"
              >
                Resolution Notes <span className="text-red-500">*</span>
              </label>
              <p className="text-xs text-gray-500 mb-2">
                Describe how you resolved this ticket. Include steps taken,
                solution applied, and any relevant details.
              </p>
              <textarea
                id="resolution_notes"
                value={resolutionNotes}
                onChange={(e) => setResolutionNotes(e.target.value)}
                rows={8}
                required
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 resize-none text-black"
                placeholder="Example:&#10;1. Identified the issue as a network connectivity problem&#10;2. Reset the network adapter&#10;3. Verified connectivity was restored&#10;4. Confirmed with user that issue is resolved"
              />
              {!resolutionNotes.trim() && (
                <p className="text-xs text-red-500 mt-1">
                  This field is required
                </p>
              )}
            </div>

            {/* Create KB Article Option */}
            {onCreateKB && (
              <div className="flex items-start gap-3 p-4 bg-blue-50 rounded-lg border border-blue-200">
                <input
                  type="checkbox"
                  id="create_kb"
                  checked={createKB}
                  onChange={(e) => setCreateKB(e.target.checked)}
                  className="mt-1 w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                />
                <label
                  htmlFor="create_kb"
                  className="flex-1 text-sm text-gray-700 cursor-pointer"
                >
                  <div className="flex items-center gap-2 mb-1">
                    <FileText className="w-4 h-4 text-blue-600" />
                    <span className="font-medium">
                      Create Knowledge Base Article
                    </span>
                  </div>
                  <p className="text-xs text-gray-600">
                    Create a knowledge base article from this resolution to help
                    with similar issues in the future.
                  </p>
                </label>
              </div>
            )}
          </div>
        </form>

        {/* Footer */}
        <div className="border-t border-gray-200 p-6 bg-gray-50 flex items-center justify-between">
          <p className="text-sm text-gray-600">
            <AlertCircle className="w-4 h-4 inline mr-1" />
            This will mark the ticket as Solved
          </p>
          <div className="flex gap-3">
            <button
              type="button"
              onClick={handleClose}
              disabled={submitting}
              className="px-4 py-2 text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              onClick={handleSubmit}
              disabled={!resolutionNotes.trim() || submitting}
              className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center gap-2 font-medium"
            >
              {submitting ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  Resolving...
                </>
              ) : (
                <>
                  <CheckCircle className="w-4 h-4" />
                  Resolve Ticket
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
