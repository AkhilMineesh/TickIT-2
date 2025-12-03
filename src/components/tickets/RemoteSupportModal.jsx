"use client";

import { useState, useEffect } from "react";
import {
  X,
  Monitor,
  Copy,
  CheckCircle2,
  ExternalLink,
  AlertCircle,
  Download,
  RefreshCw,
} from "lucide-react";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import {
  getInstallationInstructions,
  getDWServiceDashboardUrl,
} from "@/services/dwservice.service";

/**
 * RemoteSupportModal Component
 *
 * Modal for assigning DWService installation codes to tickets
 * Supports both read-write (support staff) and read-only (employees) modes
 */
export default function RemoteSupportModal({ isOpen, onClose, ticket, user }) {
  const [loading, setLoading] = useState(false);
  const [installationCode, setInstallationCode] = useState("");
  const [agentName, setAgentName] = useState("");
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);
  const [agent, setAgent] = useState(null);
  const [checkingAgent, setCheckingAgent] = useState(false);

  const ticketSource = ticket?._is_solman ? "sap" : "glpi";
  const instructions = getInstallationInstructions();
  const dashboardUrl = getDWServiceDashboardUrl();

  // Check if user is employee (read-only mode) or support staff (read-write mode)
  const userRole = user?.role?.toLowerCase();
  const isEmployee = userRole === "employee";
  const isReadOnly = isEmployee; // Employees can only view, not assign

  // Check for existing agent when modal opens
  useEffect(() => {
    if (isOpen && ticket?.id) {
      checkExistingAgent();
    } else {
      // Reset state when modal closes
      setAgent(null);
      setSuccess(false);
      setInstallationCode("");
      setAgentName("");
      setError(null);
    }
  }, [isOpen, ticket?.id]);

  const checkExistingAgent = async () => {
    setCheckingAgent(true);
    try {
      // Get user info from client-side
      const { getUser } = await import("@/lib/auth");
      const currentUser = getUser();

      const response = await fetch(
        `/api/remote-support/agent?ticketId=${ticket.id}&ticketSource=${ticketSource}`,
        {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
          },
        }
      );
      const data = await response.json();

      if (data.success && data.agent) {
        setAgent(data.agent);
        setInstallationCode(data.agent.installation_code);
        setAgentName(data.agent.agent_name);
        setSuccess(true);
      }
    } catch (err) {
      console.error("Error checking agent:", err);
    } finally {
      setCheckingAgent(false);
    }
  };

  if (!isOpen) return null;

  const handleAssignCode = async () => {
    if (!installationCode.trim()) {
      setError("Please enter an installation code");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      // Get user info - use prop if available, otherwise get from localStorage
      let currentUser = user;
      if (!currentUser) {
        const { getUser } = await import("@/lib/auth");
        currentUser = getUser();
      }

      if (!currentUser) {
        setError("You must be logged in to assign installation codes");
        setLoading(false);
        return;
      }

      const response = await fetch("/api/remote-support/assign-code", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ticketId: ticket.id,
          installationCode: installationCode.trim(),
          agentName: agentName.trim() || `Agent-${ticket.id}`,
          requesterUserId: ticket.requester_user_id || null,
          ticketSource: ticketSource,
          // Pass user info from client-side (needed because API routes can't access localStorage)
          user: {
            id: currentUser.user_id || currentUser.id,
            user_id: currentUser.user_id,
            role: currentUser.role,
            email: currentUser.email,
          },
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to assign installation code");
      }

      setSuccess(true);
      // Refresh agent info
      await checkExistingAgent();
    } catch (err) {
      console.error("Error assigning installation code:", err);
      setError(
        err.message || "Failed to assign installation code. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleCopyCode = async () => {
    if (!installationCode) return;

    try {
      await navigator.clipboard.writeText(installationCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error("Failed to copy code:", err);
      setError("Failed to copy code. Please copy manually.");
    }
  };

  const handleOpenDashboard = () => {
    window.open(dashboardUrl, "_blank");
  };

  // For employees, always check for existing agent when modal opens (read-only view)
  useEffect(() => {
    if (isOpen && ticket?.id && isReadOnly) {
      checkExistingAgent();
    }
  }, [isOpen, ticket?.id, isReadOnly]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
      <div className="bg-card border border-border rounded-lg shadow-xl w-full max-w-2xl mx-4 max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-border">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-primary/10 rounded-lg">
              <Monitor className="w-5 h-5 text-primary" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-foreground">
                Request Remote Support
              </h2>
              <p className="text-sm text-muted-foreground">
                Assign DWService installation code to this ticket
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-muted rounded-lg transition-colors"
          >
            <X className="w-5 h-5 text-muted-foreground" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-4">
          {/* Ticket Info */}
          <div className="flex flex-row gap-4 justify-between">
            <div className="w-1/2 p-4 bg-muted rounded-lg">
              <p className="text-md text-muted-foreground mb-1">Ticket ID</p>
              <p className="text-lg font-semibold text-foreground">
                {ticket?.id || "N/A"}
              </p>
            </div>

            {/* Existing Agent Info */}
            {agent && success && (
              <div className="w-1/2 p-4 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg">
                <div className="flex items-center gap-2 mb-2">
                  <CheckCircle2 className="w-4 h-4 text-green-600 dark:text-green-400" />
                  <p className="text-sm font-medium text-green-900 dark:text-green-100">
                    Installation code already assigned
                  </p>
                </div>
                <div className="space-y-2 text-sm">
                  <p>
                    <span className="font-medium">Agent:</span> {agent.agent_name}
                  </p>
                  <p>
                    <span className="font-medium">Status:</span>{" "}
                    <span className="capitalize">{agent.device_status}</span>
                  </p>
                  {agent.device_name && (
                    <p>
                      <span className="font-medium">Device:</span>{" "}
                      {agent.device_name}
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Installation Code Input - Only show for support staff (not read-only) */}
          {!success && !isReadOnly && (
            <div className="space-y-2">
              <label className="text-sm font-medium text-foreground">
                Installation Code <span className="text-destructive">*</span>
              </label>
              <Input
                type="text"
                value={installationCode}
                onChange={(e) => setInstallationCode(e.target.value)}
                placeholder="Enter installation code from DWService dashboard"
                disabled={loading || success}
              />
              <p className="text-xs text-muted-foreground">
                Get this code from your DWService dashboard after creating an
                agent
              </p>
            </div>
          )}

          {/* For employees: Show message if no code assigned yet */}
          {isReadOnly && !agent && !checkingAgent && (
            <div className="p-4 bg-muted border border-border rounded-lg">
              <p className="text-sm text-muted-foreground text-center">
                No installation code has been assigned yet. Please wait for
                support staff to assign one.
              </p>
            </div>
          )}

          {/* Loading state for employees checking agent */}
          {isReadOnly && checkingAgent && (
            <div className="p-4 bg-muted border border-border rounded-lg flex items-center justify-center gap-2">
              <RefreshCw className="w-4 h-4 animate-spin text-muted-foreground" />
              <p className="text-sm text-muted-foreground">
                Checking for installation code...
              </p>
            </div>
          )}

          {/* Agent Name Input - Only show for support staff */}
          {!success && !isReadOnly && (
            <div className="space-y-2">
              <label className="text-sm font-medium text-foreground">
                Agent Name (Optional)
              </label>
              <Input
                type="text"
                value={agentName}
                onChange={(e) => setAgentName(e.target.value)}
                placeholder={`Agent-${ticket?.id || "XXX"}`}
                disabled={loading || success}
              />
              <p className="text-xs text-muted-foreground">
                A friendly name to identify this agent
              </p>
            </div>
          )}

          {/* Error Message */}
          {error && (
            <div className="p-3 bg-destructive/10 border border-destructive/20 rounded-lg flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-destructive mt-0.5 shrink-0" />
              <p className="text-sm text-destructive">{error}</p>
            </div>
          )}

          {/* Success: Installation Code Display */}
          {success && agent && (
            <div className="space-y-3 p-4 bg-primary/5 border border-primary/20 rounded-lg">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-primary" />
                <p className="text-sm font-medium text-foreground">
                  Installation code assigned successfully
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Input
                  value={installationCode}
                  readOnly
                  className="flex-1 text-xs font-mono font-semibold"
                />
                <Button
                  onClick={handleCopyCode}
                  variant="outline"
                  size="sm"
                  className=" cursor-pointer shrink-0"
                >
                  {copied ? (
                    <>
                      <CheckCircle2 className="w-4 h-4 mr-2" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4 mr-2" />
                      Copy
                    </>
                  )}
                </Button>
              </div>

              {/* Instructions for Requester */}
              <div className="p-3 bg-muted rounded-lg">
                <p className="text-xs font-semibold text-foreground mb-2">
                  Instructions for Requester:
                </p>
                <ol className="text-xs text-muted-foreground space-y-1 list-decimal list-inside">
                  {instructions.forRequester.steps.map((step, idx) => (
                    <li key={idx}>{step}</li>
                  ))}
                </ol>
                <div className="mt-3 pt-3 border-t border-border">
                  <p className="text-xs font-semibold text-foreground mb-2">
                    Download Link:
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <a
                      href={
                        instructions.forRequester.downloadLinks.main ||
                        instructions.forRequester.downloadLinks.windows
                      }
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-md text-primary underline flex items-center gap-1"
                    >
                      <Download className="w-4 h-4" />
                      Download DWAgent (Windows, Mac, Linux)
                    </a>
                  </div>
                  <p className="text-xs text-muted-foreground mt-2">
                    Visit the official DWService download page to get the
                    installer for your operating system
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Info Box */}
          {!success && (
            <div className="p-3 bg-muted rounded-lg">
              <p className="text-xs text-muted-foreground">
                <strong>Note:</strong> You need to create an agent in your
                DWService dashboard first, then enter the installation code
                here. The requester will install DWAgent and enter this code to
                link their device.
              </p>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between gap-3 p-6 border-t border-border">
          <Button
            onClick={handleOpenDashboard}
            variant="outline"
            className="cursor-pointer flex items-center gap-2"
          >
            <ExternalLink className="w-4 h-4" />
            Open DWService Dashboard
          </Button>
          <div className="flex items-center gap-3">
            <Button className = "cursor-pointer" onClick={onClose} variant="outline" disabled={loading}>
              {success ? "Close" : "Cancel"}
            </Button>
            {!success && (
              <Button
                onClick={handleAssignCode}
                disabled={loading || !installationCode.trim()}
              >
                {loading ? (
                  <>
                    <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                    Assigning...
                  </>
                ) : (
                  "Assign Code"
                )}
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
