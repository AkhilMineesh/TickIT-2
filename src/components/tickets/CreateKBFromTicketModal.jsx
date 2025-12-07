"use client";

import { useState, useEffect } from "react";
import { FileText, AlertCircle, Save, Loader2, CheckCircle, Sparkles } from "lucide-react";
import { getUser } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

/**
 * CreateKBFromTicketModal Component
 *
 * Creates a Knowledge Base article from a resolved ticket
 */
export default function CreateKBFromTicketModal({
  ticketId,
  isOpen,
  onClose,
  onSuccess,
  ticketSource,
  ticketData,
  resolutionSteps,
  conversations = [],
}) {
  const currentUser = getUser();
  const [articleData, setArticleData] = useState(null);
  const [title, setTitle] = useState("");
  const [summary, setSummary] = useState("");
  const [generating, setGenerating] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);

  // Auto-generate article data when modal opens
  useEffect(() => {
    if (isOpen && ticketData) {
      setGenerating(true);
      setError(null);
      setSuccess(false);
      
      // Generate all article data automatically
      const generatedData = generateArticleData(ticketData, resolutionSteps, conversations);
      setArticleData(generatedData);
      
      // Set editable fields (title and summary can be adjusted if needed)
      setTitle(generatedData.title);
      setSummary(generatedData.summary);
      
      setGenerating(false);
    }
  }, [isOpen, ticketData, resolutionSteps, ticketId, conversations]);

  // Extract conversation data
  const extractConversationData = (conversations) => {
    if (!conversations || conversations.length === 0) {
      return {
        userIssue: null,
        supportSummary: null,
        resolutionPath: null,
        userConfirmation: null,
      };
    }

    // Separate user and support messages
    const userMessages = conversations.filter(
      (msg) => msg.role === "user" || msg.sender_role === "employee"
    );
    const supportMessages = conversations.filter(
      (msg) => msg.role === "support" || msg.sender_role === "support"
    );

    // Extract user-reported issue (first user message)
    const userIssue =
      userMessages.length > 0
        ? userMessages[0].message || userMessages[0].content
        : null;

    // Extract user confirmation (last user message if it's positive)
    const lastUserMessage =
      userMessages.length > 0
        ? userMessages[userMessages.length - 1].message ||
          userMessages[userMessages.length - 1].content
        : null;
    const userConfirmation =
      lastUserMessage &&
      (lastUserMessage.toLowerCase().includes("thank") ||
        lastUserMessage.toLowerCase().includes("worked") ||
        lastUserMessage.toLowerCase().includes("resolved") ||
        lastUserMessage.toLowerCase().includes("fixed"))
        ? lastUserMessage
        : null;

    // Generate support interaction summary
    const supportSummary =
      supportMessages.length > 0
        ? supportMessages
            .map((msg) => msg.message || msg.content)
            .join(" ")
            .substring(0, 500)
        : null;

    // Generate resolution path
    const resolutionPath =
      supportMessages.length > 0
        ? `1. Initial diagnosis: ${supportMessages[0]?.message?.substring(0, 100) || "Issue identified"}\n2. Troubleshooting: ${supportMessages.length > 1 ? supportMessages[1]?.message?.substring(0, 100) : "Steps provided"}\n3. Resolution: ${formatResolutionSteps(resolutionSteps).substring(0, 200)}`
        : null;

    return {
      userIssue,
      supportSummary,
      resolutionPath,
      userConfirmation,
    };
  };

  // Generate complete article data from ticket and conversations
  const generateArticleData = (ticket, resolution, conversations) => {
    const ticketTitle = ticket.name || ticket.title || `Ticket #${ticket.id}`;
    const ticketDescription = ticket.content || ticket.description || "";
    const ticketCategory = ticket.itilcategory_label || "General IT";
    const ticketPriority = ticket.priority_label || "Medium";

    // Extract conversation data
    const convData = extractConversationData(conversations);

    // Generate title (more descriptive)
    const generatedTitle = `${ticketTitle} - Resolution Guide`;

    // Generate summary (first 200 chars of problem + resolution)
    const resolutionText = formatResolutionSteps(resolution);
    const summaryText = `${ticketDescription.substring(0, 150)}... Resolution: ${resolutionText.substring(0, 50)}`;
    const generatedSummary = summaryText.substring(0, 200).trim();

    // Generate full content
    const content = generateKBArticleTemplate(ticket, resolution, conversations);

    // Parse resolution steps into array
    let resolutionStepsArray = [];
    if (Array.isArray(resolution)) {
      resolutionStepsArray = resolution.map((step) => {
        if (typeof step === "string") return step;
        return step.description || step.action_taken || String(step);
      });
    } else if (resolution) {
      const steps = String(resolution)
        .split(/\n|\d+\./)
        .filter((s) => s.trim().length > 0)
        .map((s) => s.trim());
      resolutionStepsArray = steps;
    }

    // Build troubleshooting history from conversations
    const troubleshootingHistory = conversations
      .filter((msg) => msg.role === "support" || msg.sender_role === "support")
      .map((msg, index) => ({
        attempt: `Support Response ${index + 1}`,
        result: index === conversations.length - 1 ? "Success" : "Partial",
        timestamp: msg.created_at || new Date().toISOString(),
        diagnostic_steps: [msg.message || msg.content],
      }));

    // Generate tags
    const generatedTags = generateTags(ticket);

    return {
      title: generatedTitle,
      summary: generatedSummary,
      content: content,
      category: ticketCategory,
      tags: generatedTags.split(", ").filter(t => t.length > 0),
      status: "published",
      problem_summary: ticketDescription.substring(0, 500) || null,
      symptoms: extractSymptoms(ticketDescription),
      error_messages: extractErrorMessages(ticketDescription, conversations),
      affected_systems: extractAffectedSystems(ticket, conversations),
      os_versions: extractOSVersions(ticket, conversations),
      software_versions: extractSoftwareVersions(ticket, conversations),
      network_environment: extractNetworkEnvironment(ticket, conversations),
      user_role: ticket.requester_name || null,
      device_info: extractDeviceInfo(ticket, conversations),
      troubleshooting: troubleshootingHistory.length > 0 ? troubleshootingHistory : null,
      root_cause: null, // Will be AI-generated
      contributing_factors: null, // Will be AI-generated
      resolution_steps: resolutionStepsArray.length > 0 ? resolutionStepsArray : null,
      verification_steps: null, // Will be AI-generated
      conversation_user_issue: convData.userIssue,
      conversation_support_summary: convData.supportSummary,
      conversation_resolution_path: convData.resolutionPath,
      user_confirmation: convData.userConfirmation,
      prevention: null, // Will be AI-generated
      best_practices: null, // Will be AI-generated
      related_articles: null,
      related_tickets: ticketId ? [String(ticketId)] : null,
      external_resources: null,
      priority: mapPriority(ticket.priority_label || ticket.priority),
      complexity: determineComplexity(resolutionStepsArray, troubleshootingHistory),
      target_audience: "Employee",
    };
  };

  // Generate KB article template
  const generateKBArticleTemplate = (ticket, resolution, conversations) => {
    const ticketTitle = ticket.name || ticket.title || `Ticket #${ticket.id}`;
    const ticketDescription = ticket.content || ticket.description || "";
    const ticketCategory = ticket.itilcategory_label || "General IT";
    const ticketPriority = ticket.priority_label || "Medium";

    // Extract conversation data
    const convData = extractConversationData(conversations);

    return `# ${ticketTitle}

## Problem Description

${ticketDescription}

## Category
${ticketCategory}

## Priority
${ticketPriority}

## Resolution Steps

${formatResolutionSteps(resolution)}

## Additional Notes

- Ticket ID: #${ticket.id}
- Resolved on: ${new Date().toLocaleDateString()}
- Source: ${ticketSource || "GLPI"}

## Related Information

Add any additional context, related articles, or helpful resources here.
`;
  };

  // Format resolution steps for better readability
  const formatResolutionSteps = (resolution) => {
    if (!resolution) return "No resolution steps provided.";

    // Handle array format (from aiResolutionSteps)
    if (Array.isArray(resolution)) {
      return resolution
        .map((step, index) => {
          const stepNum = step.step || index + 1;
          const desc = step.description || step.action_taken || "";
          const action = step.action_taken || "";
          if (action && action !== desc) {
            return `${stepNum}. ${desc}\n   ${action}`;
          }
          return `${stepNum}. ${desc}`;
        })
        .join("\n\n");
    }

    // Handle string format
    const resolutionStr = String(resolution);

    // Check if resolution is already formatted (has numbered steps)
    if (
      resolutionStr.includes("\n") ||
      resolutionStr.includes("1.") ||
      resolutionStr.includes("-")
    ) {
      // Split by newlines and format each line
      const lines = resolutionStr.split("\n").filter((line) => line.trim());
      return lines
        .map((line, index) => {
          const trimmed = line.trim();
          // If line starts with a number or bullet, keep it as is
          if (/^[\d\-•]/.test(trimmed)) {
            return trimmed;
          }
          // Otherwise, add numbering
          return `${index + 1}. ${trimmed}`;
        })
        .join("\n");
    }

    // If it's a single paragraph, format it as steps
    const sentences = resolutionStr.split(/[.!?]+/).filter((s) => s.trim());
    return sentences
      .map((sentence, index) => `${index + 1}. ${sentence.trim()}.`)
      .join("\n");
  };

  // Generate tags from ticket information
  const generateTags = (ticket) => {
    const tagList = [];

    if (ticket.itilcategory_label) {
      tagList.push(ticket.itilcategory_label);
    }
    if (ticket.priority_label) {
      tagList.push(ticket.priority_label);
    }
    if (ticketSource) {
      tagList.push(ticketSource);
    }

    return tagList.join(", ");
  };

  // Helper functions to extract fields from ticket and conversations
  const extractSymptoms = (description) => {
    if (!description) return null;
    const symptoms = [];
    const desc = description.toLowerCase();
    if (desc.includes("cannot") || desc.includes("can't") || desc.includes("unable")) {
      symptoms.push("Unable to perform required action");
    }
    if (desc.includes("error")) {
      symptoms.push("Error messages displayed");
    }
    if (desc.includes("slow") || desc.includes("lag")) {
      symptoms.push("Performance degradation");
    }
    if (desc.includes("crash") || desc.includes("freeze")) {
      symptoms.push("Application/system crashes or freezes");
    }
    return symptoms.length > 0 ? symptoms : null;
  };

  const extractErrorMessages = (description, conversations) => {
    const errors = [];
    const allText = [
      description,
      ...(conversations || []).map((c) => c.message || c.content || ""),
    ]
      .join(" ")
      .toLowerCase();

    // Look for common error patterns
    const errorPatterns = [
      /error[:\s]+([^.\n]+)/gi,
      /exception[:\s]+([^.\n]+)/gi,
      /failed[:\s]+([^.\n]+)/gi,
      /"([^"]*error[^"]*)"/gi,
    ];

    errorPatterns.forEach((pattern) => {
      const matches = allText.match(pattern);
      if (matches) {
        errors.push(...matches.slice(0, 3)); // Limit to 3 errors
      }
    });

    return errors.length > 0 ? errors.join("; ") : null;
  };

  const extractAffectedSystems = (ticket, conversations) => {
    const systems = [];
    const allText = [
      ticket?.content || "",
      ticket?.description || "",
      ...(conversations || []).map((c) => c.message || c.content || ""),
    ]
      .join(" ")
      .toLowerCase();

    if (allText.includes("windows")) systems.push("Windows");
    if (allText.includes("linux") || allText.includes("ubuntu")) systems.push("Linux");
    if (allText.includes("mac") || allText.includes("macos")) systems.push("macOS");
    if (allText.includes("vpn")) systems.push("VPN");
    if (allText.includes("network")) systems.push("Network");
    if (allText.includes("email") || allText.includes("outlook")) systems.push("Email");
    if (allText.includes("database") || allText.includes("sql")) systems.push("Database");

    return systems.length > 0 ? systems : null;
  };

  const extractOSVersions = (ticket, conversations) => {
    const versions = [];
    const allText = [
      ticket?.content || "",
      ticket?.description || "",
      ...(conversations || []).map((c) => c.message || c.content || ""),
    ]
      .join(" ");

    const versionPatterns = [
      /windows\s+(\d+)/gi,
      /windows\s+(\d+h\d+)/gi,
      /ubuntu\s+(\d+\.\d+)/gi,
      /macos\s+(\d+\.\d+)/gi,
    ];

    versionPatterns.forEach((pattern) => {
      const matches = allText.match(pattern);
      if (matches) {
        versions.push(...matches.slice(0, 3));
      }
    });

    return versions.length > 0 ? versions : null;
  };

  const extractSoftwareVersions = (ticket, conversations) => {
    const versions = [];
    const allText = [
      ticket?.content || "",
      ticket?.description || "",
      ...(conversations || []).map((c) => c.message || c.content || ""),
    ]
      .join(" ");

    const versionPatterns = [
      /version\s+(\d+\.\d+\.\d+)/gi,
      /v(\d+\.\d+)/gi,
      /(\d+\.\d+\.\d+)/g,
    ];

    versionPatterns.forEach((pattern) => {
      const matches = allText.match(pattern);
      if (matches) {
        versions.push(...matches.slice(0, 5));
      }
    });

    return versions.length > 0 ? versions : null;
  };

  const extractNetworkEnvironment = (ticket, conversations) => {
    const allText = [
      ticket?.content || "",
      ticket?.description || "",
      ...(conversations || []).map((c) => c.message || c.content || ""),
    ]
      .join(" ")
      .toLowerCase();

    if (allText.includes("vpn")) return "VPN";
    if (allText.includes("remote")) return "Remote";
    if (allText.includes("office") || allText.includes("on-site")) return "Office Network";
    return null;
  };

  const extractDeviceInfo = (ticket, conversations) => {
    const allText = [
      ticket?.content || "",
      ticket?.description || "",
      ...(conversations || []).map((c) => c.message || c.content || ""),
    ]
      .join(" ")
      .toLowerCase();

    if (allText.includes("laptop")) return "Laptop";
    if (allText.includes("desktop")) return "Desktop";
    if (allText.includes("mobile") || allText.includes("phone")) return "Mobile Device";
    return null;
  };

  const mapPriority = (priority) => {
    if (!priority) return null;
    const p = String(priority).toLowerCase();
    if (p.includes("critical") || p.includes("emergency")) return "Critical";
    if (p.includes("high")) return "High";
    if (p.includes("medium") || p.includes("normal")) return "Medium";
    if (p.includes("low")) return "Low";
    return "Medium";
  };

  const determineComplexity = (resolutionSteps, troubleshootingHistory) => {
    const stepCount = resolutionSteps?.length || 0;
    const troubleshootingCount = troubleshootingHistory?.length || 0;

    if (stepCount > 5 || troubleshootingCount > 3) return "Complex";
    if (stepCount > 2 || troubleshootingCount > 1) return "Moderate";
    return "Simple";
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!articleData) {
      setError("Article data not generated. Please try again.");
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      // Use the from-ticket endpoint which allows employees to create KB articles
      const response = await fetch("/api/knowledge-base/articles/from-ticket", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          // Core fields (use edited title/summary if user changed them)
          title: title.trim() || articleData.title,
          content: articleData.content,
          summary: summary.trim() || articleData.summary,
          category: articleData.category,
          tags: articleData.tags,
          status: articleData.status,
          // All new schema fields (already generated)
          problem_summary: articleData.problem_summary,
          symptoms: articleData.symptoms,
          error_messages: articleData.error_messages,
          affected_systems: articleData.affected_systems,
          os_versions: articleData.os_versions,
          software_versions: articleData.software_versions,
          network_environment: articleData.network_environment,
          user_role: articleData.user_role,
          device_info: articleData.device_info,
          troubleshooting: articleData.troubleshooting,
          root_cause: articleData.root_cause,
          contributing_factors: articleData.contributing_factors,
          resolution_steps: articleData.resolution_steps,
          verification_steps: articleData.verification_steps,
          conversation_user_issue: articleData.conversation_user_issue,
          conversation_support_summary: articleData.conversation_support_summary,
          conversation_resolution_path: articleData.conversation_resolution_path,
          user_confirmation: articleData.user_confirmation,
          prevention: articleData.prevention,
          best_practices: articleData.best_practices,
          related_articles: articleData.related_articles,
          related_tickets: articleData.related_tickets,
          external_resources: articleData.external_resources,
          priority: articleData.priority,
          complexity: articleData.complexity,
          target_audience: articleData.target_audience,
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        const errorMessage =
          data.error || data.details || "Failed to create article";
        throw new Error(errorMessage);
      }

      setSuccess(true);

      // Call onSuccess callback with created article
      if (onSuccess) {
        onSuccess(data.article);
      }

      // Close modal after a brief delay to show success
      setTimeout(() => {
        onClose();
      }, 1500);
    } catch (err) {
      console.error("Error creating KB article:", err);
      setError(err.message || "Failed to create article. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleClose = () => {
    // Reset state
    setArticleData(null);
    setTitle("");
    setSummary("");
    setError(null);
    setSuccess(false);
    setGenerating(false);
    setSubmitting(false);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && handleClose()}>
      <DialogContent className="max-w-2xl max-h-[90vh] flex flex-col gap-0 p-0 overflow-hidden">
        {/* Header */}
        <DialogHeader className="px-6 pt-6 pb-4 border-b border-border">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
              <FileText className="w-5 h-5 text-primary" />
            </div>
            <div className="flex-1">
              <DialogTitle className="text-2xl font-bold text-foreground">
                Create Knowledge Base Article
              </DialogTitle>
              <DialogDescription className="text-sm text-muted-foreground mt-1">
                Auto-generated from Ticket #{ticketId} and conversation history
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        {/* Content */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto">
          <div className="px-6 pt-6 pb-4 space-y-6">
            {generating && (
              <div className="flex flex-col items-center justify-center py-12 space-y-4">
                <Loader2 className="w-8 h-8 text-primary animate-spin" />
                <p className="text-sm text-muted-foreground">
                  Analyzing ticket and conversation data...
                </p>
              </div>
            )}

            {!generating && articleData && (
              <>
                {error && (
                  <div className="p-4 bg-destructive/10 border border-destructive/20 rounded-lg flex items-start gap-3">
                    <AlertCircle className="w-5 h-5 text-destructive flex-shrink-0 mt-0.5" />
                    <div className="flex-1">
                      <p className="text-destructive font-medium">Error</p>
                      <p className="text-destructive/80 text-sm">{error}</p>
                    </div>
                  </div>
                )}

                {success && (
                  <div className="p-4 bg-green-50 border border-green-200 rounded-lg flex items-start gap-3">
                    <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" />
                    <div className="flex-1">
                      <p className="text-green-800 font-medium">Success!</p>
                      <p className="text-green-700 text-sm">
                        Knowledge base article created successfully.
                      </p>
                    </div>
                  </div>
                )}

                {/* Info Banner */}
                <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg flex items-start gap-3">
                  <Sparkles className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
                  <div className="flex-1">
                    <p className="text-blue-900 font-medium text-sm">
                      Article Auto-Generated
                    </p>
                    <p className="text-blue-800 text-xs mt-1">
                      This article has been automatically generated from the ticket details and conversation history. 
                      You can adjust the title and summary below if needed. All other fields are automatically populated.
                    </p>
                  </div>
                </div>

                {/* Editable Fields */}
                <div className="space-y-4">
                  {/* Title */}
                  <div className="space-y-2">
                    <label
                      htmlFor="kb_title"
                      className="block text-sm font-semibold text-foreground"
                    >
                      Article Title
                    </label>
                    <Input
                      id="kb_title"
                      type="text"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="Article title"
                    />
                  </div>

                  {/* Summary */}
                  <div className="space-y-2">
                    <label
                      htmlFor="kb_summary"
                      className="block text-sm font-semibold text-foreground"
                    >
                      Summary
                    </label>
                    <Textarea
                      id="kb_summary"
                      value={summary}
                      onChange={(e) => setSummary(e.target.value)}
                      rows={3}
                      placeholder="Brief summary of the article"
                    />
                  </div>
                </div>

                {/* Auto-Generated Info Preview */}
                <div className="space-y-3 pt-4 border-t border-border">
                  <h3 className="text-sm font-semibold text-foreground">
                    Auto-Generated Information
                  </h3>
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <span className="text-muted-foreground">Category:</span>
                      <span className="ml-2 font-medium">{articleData.category}</span>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Priority:</span>
                      <span className="ml-2 font-medium">{articleData.priority || "N/A"}</span>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Complexity:</span>
                      <span className="ml-2 font-medium">{articleData.complexity || "N/A"}</span>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Tags:</span>
                      <span className="ml-2 font-medium">
                        {articleData.tags?.length > 0
                          ? articleData.tags.slice(0, 3).join(", ")
                          : "None"}
                      </span>
                    </div>
                  </div>
                  {articleData.resolution_steps && (
                    <div className="mt-3">
                      <span className="text-muted-foreground text-sm">
                        Resolution Steps: {articleData.resolution_steps.length} step(s)
                      </span>
                    </div>
                  )}
                  {articleData.troubleshooting && (
                    <div>
                      <span className="text-muted-foreground text-sm">
                        Troubleshooting Attempts: {articleData.troubleshooting.length}
                      </span>
                    </div>
                  )}
                </div>
              </>
            )}
          </div>

          {/* Footer */}
          <DialogFooter className="px-6 py-4 border-t border-border bg-muted/30">
            <div className="flex items-center justify-between w-full">
              <p className="text-sm text-muted-foreground flex items-center gap-2">
                <AlertCircle className="w-4 h-4" />
                Article will be created automatically
              </p>
              <div className="flex gap-3">
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleClose}
                  disabled={submitting || generating}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  onClick={handleSubmit}
                  disabled={!articleData || submitting || generating || success}
                >
                  {submitting ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Creating...
                    </>
                  ) : success ? (
                    <>
                      <CheckCircle className="w-4 h-4 mr-2" />
                      Created
                    </>
                  ) : (
                    <>
                      <Save className="w-4 h-4 mr-2" />
                      Create Article
                    </>
                  )}
                </Button>
              </div>
            </div>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
