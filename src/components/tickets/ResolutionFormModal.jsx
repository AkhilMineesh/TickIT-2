"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, CheckCircle, BookOpen, Loader2, AlertCircle } from "lucide-react";
import { getUser } from "@/lib/auth";
import { canUserResolveTicket } from "@/utils/team-filtering";

export default function ResolutionFormModal({
  ticket,
  isOpen,
  onClose,
  onSuccess,
  onCreateKB,
  ticketSource = "GLPI", // "GLPI" for ticket_details, "Solman" for solman_tickets
}) {
  const [resolutionSteps, setResolutionSteps] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [createKBArticle, setCreateKBArticle] = useState(true); // Default to true

  // Reset form when modal opens/closes
  useEffect(() => {
    if (isOpen) {
      setResolutionSteps("");
      setError(null);
      setCreateKBArticle(true);
    }
  }, [isOpen, ticket]);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!resolutionSteps.trim()) {
      setError("Resolution steps are required");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      // Get current user to verify they can resolve this ticket
      const user = getUser();
      
      // Verify user can resolve this specific ticket (must be support team member AND ticket belongs to their team)
      if (!canUserResolveTicket(user, ticket)) {
        setError("You can only resolve tickets assigned to your team");
        setLoading(false);
        return;
      }

      // Determine API endpoint based on ticket source
      // Check if ticket is from Solman or GLPI
      // Solman tickets have _source: 'solman_tickets' in _originalTicket
      // GLPI tickets are from ticket_details table (no _source field or _source !== 'solman_tickets')
      const isSolmanTicket = 
        ticketSource === "Solman" || 
        ticket?._originalTicket?._source === 'solman_tickets';
      
      // If not explicitly Solman, treat as GLPI (from ticket_details)
      // ticketSource can be "GLPI", "Email", "Chat", "Helpdesk" - all are from ticket_details
      
      let response;
      if (isSolmanTicket) {
        // Solman ticket - use solman API
        response = await fetch(`/api/solman/tickets/${ticket?.id}`, {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            status: "Solved",
            resolution_notes: resolutionSteps.trim(),
            resolution: resolutionSteps.trim(),
            // Include user info for server-side validation
            user_id: user.user_id,
            user_email: user.email,
            team_id: user.team_id,
          }),
        });
      } else {
        // GLPI ticket (ticket_details) - use ticket resolve API
        response = await fetch(`/api/tickets/resolve`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            ticket_id: ticket?.id,
            status_id: 5, // Solved
            resolution_notes: resolutionSteps.trim(),
            // Include user info for server-side validation
            user_id: user.user_id,
            user_email: user.email,
            team_id: user.team_id,
          }),
        });
      }

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Failed to resolve ticket");
      }

      console.log("Ticket resolved:", result);

      // Get the ticket from response (handle both Solman and GLPI formats)
      const resolvedTicket = result.ticket || result;
      console.log("ResolutionFormModal: Ticket resolved, createKBArticle:", createKBArticle, "onCreateKB:", !!onCreateKB, "resolvedTicket:", resolvedTicket);

      // If user wants to create KB article, show KB creation modal
      if (createKBArticle && onCreateKB && resolvedTicket) {
        console.log("ResolutionFormModal: Opening KB creation modal");
        // Pass resolution steps to KB modal
        const ticketWithResolution = {
          ...resolvedTicket,
          resolution_notes: resolutionSteps.trim(),
          resolution: resolutionSteps.trim(),
        };
        
        // DON'T call onSuccess or onClose here - let handleCreateKB handle everything
        // Call onCreateKB which will:
        // 1. Set kbTicket (triggers useEffect to open KB modal)
        // 2. Update ticket status
        // 3. Close this resolution modal
        console.log("ResolutionFormModal: Calling onCreateKB");
        onCreateKB(ticketWithResolution, resolutionSteps.trim());
        
        // Close this modal after onCreateKB has set kbTicket
        // Use a small delay to ensure state is set
        setTimeout(() => {
          onClose();
        }, 200);
      } else {
        console.log("ResolutionFormModal: Skipping KB creation - createKBArticle:", createKBArticle, "onCreateKB:", !!onCreateKB);
        // Just close and update ticket status
        if (onSuccess) {
          onSuccess(resolvedTicket);
        }
        onClose();
      }
    } catch (err) {
      console.error("Error resolving ticket:", err);
      setError(err.message || "Failed to resolve ticket");
      setLoading(false);
      // Don't close modal on error - let user see the error and retry
      return;
    }
  };

  if (!isOpen || !ticket) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 bg-black/20 backdrop-blur-sm flex items-center justify-center z-50 p-4">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.95 }}
          className="bg-white rounded-2xl shadow-xl max-w-2xl w-full max-h-[90vh] overflow-hidden flex flex-col"
        >
          {/* Header */}
          <div className="p-6 border-b border-gray-200 bg-white flex items-center justify-between">
            <div className="flex items-center gap-3">
              <CheckCircle className="w-6 h-6 text-green-600" />
              <div>
                <h2 className="text-2xl font-bold text-gray-900">
                  Resolve Ticket
                </h2>
                <p className="text-sm text-gray-600 mt-1">
                  Ticket #{ticket.id}: {ticket.title}
                </p>
              </div>
            </div>
            <button
              onClick={onClose}
              disabled={loading}
              className="p-2 hover:bg-gray-100 rounded-lg transition-colors text-gray-600 hover:text-gray-900 disabled:opacity-50"
              title="Close"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Content */}
          <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 bg-white">
            <div className="space-y-6">
              {/* Ticket Info */}
              <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
                <h3 className="text-sm font-medium text-gray-700 mb-2">
                  Ticket Details
                </h3>
                <div className="space-y-1 text-sm text-gray-600">
                  <p>
                    <span className="font-medium">Title:</span> {ticket.title}
                  </p>
                  <p>
                    <span className="font-medium">Category:</span>{" "}
                    {ticket.category || "General"}
                  </p>
                  {ticket.description && (
                    <div className="mt-2">
                      <span className="font-medium">Description:</span>
                      <p className="text-gray-500 mt-1 line-clamp-2">
                        {ticket.description}
                      </p>
                    </div>
                  )}
                </div>
              </div>

              {/* Resolution Steps */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Resolution Steps *
                </label>
                <p className="text-xs text-gray-500 mb-2">
                  Describe the steps taken to resolve this issue. This will be
                  saved as the resolution notes for the ticket.
                </p>
                <textarea
                  value={resolutionSteps}
                  onChange={(e) => setResolutionSteps(e.target.value)}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white text-gray-900 placeholder:text-gray-400 resize-none"
                  rows="8"
                  placeholder="Enter the resolution steps...&#10;&#10;Example:&#10;1. Identified the root cause as...&#10;2. Applied the fix by...&#10;3. Verified the solution by..."
                  required
                />
              </div>

              {/* KB Article Option */}
              <div className="border border-gray-200 rounded-lg p-4 bg-blue-50">
                <div className="flex items-start gap-3">
                  <input
                    type="checkbox"
                    id="createKBArticle"
                    checked={createKBArticle}
                    onChange={(e) => setCreateKBArticle(e.target.checked)}
                    className="mt-1 w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                  />
                  <div className="flex-1">
                    <label
                      htmlFor="createKBArticle"
                      className="flex items-center gap-2 text-sm font-medium text-gray-900 cursor-pointer"
                    >
                      <BookOpen className="w-4 h-4 text-blue-600" />
                      Create Knowledge Base Article
                    </label>
                    <p className="text-xs text-gray-600 mt-1">
                      Convert this resolved ticket into a Knowledge Base article
                      to help users resolve similar issues in the future. You'll
                      be able to review and edit the article before publishing.
                    </p>
                  </div>
                </div>
              </div>

              {/* Error Display */}
              {error && (
                <div className="bg-red-50 border border-red-200 rounded-lg p-4 flex items-start gap-3">
                  <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
                  <div className="flex-1">
                    <p className="text-sm font-medium text-red-800">Error</p>
                    <p className="text-sm text-red-700 mt-1">{error}</p>
                  </div>
                </div>
              )}
            </div>
          </form>

          {/* Footer */}
          <div className="p-6 border-t border-gray-200 flex justify-end gap-3 bg-white">
            <button
              onClick={onClose}
              disabled={loading}
              className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors text-gray-700 disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              onClick={handleSubmit}
              disabled={loading || !resolutionSteps.trim()}
              className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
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
        </motion.div>
      </div>
    </AnimatePresence>
  );
}

