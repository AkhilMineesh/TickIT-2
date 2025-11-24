"use client";

import { useState, useEffect } from "react";
import { X, FileText, CheckCircle, AlertCircle, Save } from "lucide-react";
import { motion } from "framer-motion";
import { getUser } from "@/lib/auth";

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
}) {
  const currentUser = getUser();
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [summary, setSummary] = useState("");
  const [category, setCategory] = useState("General");
  const [tags, setTags] = useState("");
  const [status, setStatus] = useState("published");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  // Pre-populate form when modal opens or ticket data changes
  useEffect(() => {
    if (isOpen && ticketData && resolutionSteps) {
      // Generate title from ticket name
      const ticketTitle =
        ticketData.name || ticketData.title || `Ticket #${ticketId}`;
      setTitle(ticketTitle);

      // Generate summary from ticket description (first 200 chars)
      const ticketDescription =
        ticketData.content || ticketData.description || "";
      setSummary(ticketDescription.substring(0, 200).trim());

      // Generate KB article template with resolution steps
      const kbTemplate = generateKBArticleTemplate(ticketData, resolutionSteps);
      setContent(kbTemplate);

      // Set category based on ticket category
      if (ticketData.itilcategory_label) {
        setCategory(ticketData.itilcategory_label);
      }

      // Generate tags from ticket info
      const generatedTags = generateTags(ticketData);
      setTags(generatedTags);
    }
  }, [isOpen, ticketData, resolutionSteps, ticketId]);

  // Generate KB article template
  const generateKBArticleTemplate = (ticket, resolution) => {
    const ticketTitle = ticket.name || ticket.title || `Ticket #${ticket.id}`;
    const ticketDescription = ticket.content || ticket.description || "";
    const ticketCategory = ticket.itilcategory_label || "General IT";
    const ticketPriority = ticket.priority_label || "Medium";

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

    // Check if resolution is already formatted (has numbered steps)
    if (
      resolution.includes("\n") ||
      resolution.includes("1.") ||
      resolution.includes("-")
    ) {
      // Split by newlines and format each line
      const lines = resolution.split("\n").filter((line) => line.trim());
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
    const sentences = resolution.split(/[.!?]+/).filter((s) => s.trim());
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

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!title.trim() || !content.trim()) {
      setError("Title and content are required");
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      // Parse tags (comma-separated string to array)
      const tagsArray = tags
        .split(",")
        .map((tag) => tag.trim())
        .filter((tag) => tag.length > 0);

      // Use the from-ticket endpoint which allows employees to create KB articles
      const response = await fetch("/api/knowledge-base/articles/from-ticket", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          title: title.trim(),
          content: content.trim(),
          summary: summary.trim() || null,
          category: category || "General",
          tags: tagsArray,
          status: status || "published",
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        const errorMessage =
          data.error || data.details || "Failed to create article";
        throw new Error(errorMessage);
      }

      // Call onSuccess callback with created article
      if (onSuccess) {
        onSuccess(data.article);
      }

      // Close modal
      onClose();
    } catch (err) {
      console.error("Error creating KB article:", err);
      setError(err.message || "Failed to create article. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleClose = () => {
    // Reset form
    setTitle("");
    setContent("");
    setSummary("");
    setCategory("General");
    setTags("");
    setStatus("published");
    setError(null);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[60] flex items-center justify-center bg-transparent p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
    >
      <motion.div
        initial={{ scale: 0.95, opacity: 0, y: 20 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.95, opacity: 0, y: 20 }}
        className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-gradient-to-r from-purple-600 to-indigo-600 text-white p-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <FileText className="w-6 h-6" />
            <div>
              <h2 className="text-2xl font-bold">
                Create Knowledge Base Article
              </h2>
              <p className="text-purple-100 text-sm mt-1">
                From Ticket #{ticketId}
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
            {/* Title */}
            <div>
              <label
                htmlFor="kb_title"
                className="block text-sm font-semibold text-gray-700 mb-2"
              >
                Article Title <span className="text-red-500">*</span>
              </label>
              <input
                id="kb_title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500 text-black"
                placeholder="Enter article title"
              />
            </div>

            {/* Summary */}
            <div>
              <label
                htmlFor="kb_summary"
                className="block text-sm font-semibold text-gray-700 mb-2"
              >
                Summary
              </label>
              <textarea
                id="kb_summary"
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                rows={3}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500 resize-none text-black"
                placeholder="Brief summary of the article (optional)"
              />
            </div>

            {/* Content */}
            <div>
              <label
                htmlFor="kb_content"
                className="block text-sm font-semibold text-gray-700 mb-2"
              >
                Article Content <span className="text-red-500">*</span>
              </label>
              <p className="text-xs text-gray-500 mb-2">
                The resolution steps have been pre-populated. You can edit and
                enhance the content.
              </p>
              <textarea
                id="kb_content"
                value={content}
                onChange={(e) => setContent(e.target.value)}
                required
                rows={15}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500 resize-none font-mono text-sm text-black"
                placeholder="Article content (Markdown supported)"
              />
            </div>

            {/* Category and Tags */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="kb_category"
                  className="block text-sm font-semibold text-gray-700 mb-2"
                >
                  Category
                </label>
                <select
                  id="kb_category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500 text-black"
                >
                  <option value="General">General</option>
                  <option value="VPN Access">VPN Access</option>
                  <option value="Network Issues">Network Issues</option>
                  <option value="Software Installation">
                    Software Installation
                  </option>
                  <option value="Hardware Repair">Hardware Repair</option>
                  <option value="Permissions & Access">
                    Permissions & Access
                  </option>
                  <option value="Database Issues">Database Issues</option>
                  <option value="Server Issues">Server Issues</option>
                  <option value="Security Incidents">Security Incidents</option>
                  <option value="Application Access">Application Access</option>
                  <option value="System Integration">System Integration</option>
                  <option value="General IT">General IT</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="kb_tags"
                  className="block text-sm font-semibold text-gray-700 mb-2"
                >
                  Tags (comma-separated)
                </label>
                <input
                  id="kb_tags"
                  type="text"
                  value={tags}
                  onChange={(e) => setTags(e.target.value)}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500 text-black"
                  placeholder="tag1, tag2, tag3"
                />
              </div>
            </div>

            {/* Status */}
            <div>
              <label
                htmlFor="kb_status"
                className="block text-sm font-semibold text-gray-700 mb-2"
              >
                Status
              </label>
              <select
                id="kb_status"
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500 text-black"
              >
                <option value="draft">Draft</option>
                <option value="published">Published</option>
                <option value="archived">Archived</option>
              </select>
            </div>
          </div>
        </form>

        {/* Footer */}
        <div className="border-t border-gray-200 p-6 bg-gray-50 flex items-center justify-between">
          <p className="text-sm text-gray-600">
            <AlertCircle className="w-4 h-4 inline mr-1" />
            This will create a new knowledge base article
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
              disabled={!title.trim() || !content.trim() || submitting}
              className="px-6 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center gap-2 font-medium"
            >
              {submitting ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  Creating...
                </>
              ) : (
                <>
                  <Save className="w-4 h-4" />
                  Create Article
                </>
              )}
            </button>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}
