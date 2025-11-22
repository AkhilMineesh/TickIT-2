"use client";

import { useState } from "react";
import { useTicketToKB } from "@/hooks/useTicketToKB";

export default function TestTicketToKBPage() {
  const { handleTicketUpdate, KBModal } = useTicketToKB();
  const [ticketId, setTicketId] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  const testResolution = async () => {
    if (!ticketId) {
      setError("Please enter a ticket ID");
      return;
    }

    setLoading(true);
    setError(null);
    setResult(null);

    try {
      // First, get the current ticket to see its status
      const getResponse = await fetch(`/api/solman/tickets/${ticketId}`);
      const getResult = await getResponse.json();

      if (!getResponse.ok) {
        throw new Error(getResult.error || "Failed to fetch ticket");
      }

      const currentTicket = getResult.ticket;
      console.log("Current ticket:", currentTicket);

      // Update ticket status to "Solved" with resolution notes
      const updateResponse = await fetch(`/api/solman/tickets/${ticketId}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          status: "Solved",
          resolution_notes: "Issue resolved successfully. User was able to complete the task after following the troubleshooting steps.",
        }),
      });

      const updateResult = await updateResponse.json();

      if (!updateResponse.ok) {
        throw new Error(updateResult.error || "Failed to update ticket");
      }

      console.log("Update result:", updateResult);
      setResult(updateResult);

      // Check if KB article creation should be prompted
      if (updateResult.shouldCreateKBArticle) {
        console.log("✅ Ticket was resolved! KB article creation modal should appear.");
        handleTicketUpdate(updateResult);
      } else {
        console.log("ℹ️ Ticket updated but KB article creation not triggered (may already be resolved or missing resolution notes)");
      }
    } catch (err) {
      console.error("Error:", err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const testGetPreview = async () => {
    if (!ticketId) {
      setError("Please enter a ticket ID");
      return;
    }

    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const response = await fetch(`/api/knowledge-base/articles/from-ticket?ticketId=${ticketId}`);
      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Failed to fetch preview");
      }

      console.log("Preview result:", result);
      setResult(result);
    } catch (err) {
      console.error("Error:", err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/30 to-indigo-50/20 p-8">
      <div className="max-w-4xl mx-auto">
        <div className="bg-white rounded-2xl shadow-xl p-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            Test Ticket to KB Article
          </h1>
          <p className="text-gray-600 mb-8">
            Test the functionality of converting resolved tickets to Knowledge Base articles
          </p>

          {/* Ticket ID Input */}
          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Ticket ID (Solman Ticket ID)
            </label>
            <input
              type="text"
              value={ticketId}
              onChange={(e) => setTicketId(e.target.value)}
              placeholder="Enter ticket ID"
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {/* Test Buttons */}
          <div className="flex gap-4 mb-6">
            <button
              onClick={testResolution}
              disabled={loading || !ticketId}
              className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? "Testing..." : "Test Resolution & Show KB Modal"}
            </button>
            <button
              onClick={testGetPreview}
              disabled={loading || !ticketId}
              className="px-6 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? "Loading..." : "Get Article Preview"}
            </button>
          </div>

          {/* Error Display */}
          {error && (
            <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg text-red-700">
              <p className="font-medium">Error</p>
              <p className="text-sm mt-1">{error}</p>
            </div>
          )}

          {/* Result Display */}
          {result && (
            <div className="mb-6 p-4 bg-green-50 border border-green-200 rounded-lg">
              <p className="font-medium text-green-800 mb-2">Result:</p>
              <pre className="text-xs bg-white p-4 rounded border overflow-auto max-h-96">
                {JSON.stringify(result, null, 2)}
              </pre>
            </div>
          )}

          {/* Instructions */}
          <div className="mt-8 p-6 bg-blue-50 border border-blue-200 rounded-lg">
            <h2 className="font-bold text-blue-900 mb-3">Testing Instructions:</h2>
            <ol className="list-decimal list-inside space-y-2 text-sm text-blue-800">
              <li>Enter a ticket ID from your Solman tickets table</li>
              <li>Click "Test Resolution & Show KB Modal" to:
                <ul className="list-disc list-inside ml-6 mt-1">
                  <li>Update the ticket status to "Solved"</li>
                  <li>Add resolution notes</li>
                  <li>Trigger the KB article creation modal if ticket was just resolved</li>
                </ul>
              </li>
              <li>Click "Get Article Preview" to see the generated article without updating the ticket</li>
              <li>The modal will appear automatically if the ticket was successfully resolved</li>
            </ol>
          </div>
        </div>
      </div>

      {/* KB Modal */}
      <KBModal />
    </div>
  );
}

