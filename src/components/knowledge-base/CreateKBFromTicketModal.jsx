"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, BookOpen, Loader2, Save, Eye, Edit } from "lucide-react";

export default function CreateKBFromTicketModal({ ticketId, isOpen, onClose, onSuccess, ticketSource, ticketData, resolutionSteps }) {
  const [loading, setLoading] = useState(false);
  const [previewLoading, setPreviewLoading] = useState(true);
  const [error, setError] = useState(null);
  const [articleData, setArticleData] = useState(null);
  const [ticketInfo, setTicketInfo] = useState(null);
  const [viewMode, setViewMode] = useState(false);
  const [tagInput, setTagInput] = useState("");

  // Fetch article preview when modal opens
  useEffect(() => {
    if (isOpen && ticketId) {
      console.log("CreateKBFromTicketModal: Modal opened, fetching preview. ticketData:", ticketData, "resolutionSteps:", resolutionSteps);
      fetchArticlePreview();
    } else {
      // Reset state when modal closes
      setArticleData(null);
      setTicketInfo(null);
      setError(null);
      setViewMode(false);
      setPreviewLoading(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, ticketId]); // Only depend on isOpen and ticketId to prevent infinite loops

  const fetchArticlePreview = async () => {
    setPreviewLoading(true);
    setError(null);
    try {
      // If we have ticket data with resolution steps passed as props, use it directly
      const hasTicketData = ticketData && ticketData.id;
      const hasResolutionSteps = resolutionSteps && resolutionSteps.trim().length > 0;
      
      console.log("CreateKBFromTicketModal: fetchArticlePreview - hasTicketData:", hasTicketData, "hasResolutionSteps:", hasResolutionSteps, "ticketData:", ticketData, "resolutionSteps:", resolutionSteps);
      
      if (hasTicketData && hasResolutionSteps) {
        // Convert ticket to KB article format using the service
        const { convertTicketToKBArticle } = await import('@/services/ticket-to-kb.service');
        
        // Merge resolution steps into ticket data
        const ticketWithResolution = {
          ...ticketData,
          resolution_notes: resolutionSteps,
          resolution: resolutionSteps,
          status: ticketData.status || ticketData.status_label || "Solved",
        };
        
        const sourceParam = ticketSource === "Solman" ? "solman_tickets" : "ticket_details";
        const article = convertTicketToKBArticle(ticketWithResolution, sourceParam, {
          includeResolutionSteps: true,
        });
        
        // The service already adds Resolution Steps section, so no need to modify here
        // Just ensure the article is properly formatted
        
        setArticleData(article);
        setTicketInfo({
          id: ticketData.id,
          title: ticketData.title || ticketData.name,
          status: ticketData.status || ticketData.status_label,
        });
        setPreviewLoading(false);
        return;
      }
      
      // Otherwise, fetch from API
      // Determine source for API query
      const sourceParam = ticketSource === "Solman" ? "solman_tickets" : "ticket_details";
      const response = await fetch(`/api/knowledge-base/articles/from-ticket?ticketId=${ticketId}&source=${sourceParam}`);
      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Failed to fetch article preview");
      }

      // API should already include Resolution Steps section, but if not, add it
      let article = result.article;
      if (resolutionSteps && !article.content.includes("## Resolution Steps")) {
        // Insert resolution steps after Problem Description, before Solution or metadata
        if (article.content.includes("## Solution")) {
          // Replace Solution with Resolution Steps (don't keep Solution with same content)
          article = {
            ...article,
            content: article.content.replace(
              /## Solution\n\n.*?\n\n/g,
              `## Resolution Steps\n\n${resolutionSteps}\n\n`
            ),
          };
        } else {
          // If no Solution section, add Resolution Steps before the metadata
          article = {
            ...article,
            content: article.content.replace(
              /---\n\n\*Article created/g,
              `## Resolution Steps\n\n${resolutionSteps}\n\n---\n\n*Article created`
            ),
          };
        }
      } else if (resolutionSteps && article.content.includes("## Solution")) {
        // If Resolution Steps exists but Solution also has resolution content, remove duplicate Solution
        // Check if Solution section has the same content as resolution steps
        const solutionMatch = article.content.match(/## Solution\n\n(.*?)\n\n---/s);
        if (solutionMatch && solutionMatch[1].trim() === resolutionSteps.trim()) {
          // Remove duplicate Solution section
          article = {
            ...article,
            content: article.content.replace(/## Solution\n\n.*?\n\n/g, ''),
          };
        }
      }

      setArticleData(article);
      setTicketInfo(result.ticket);

      if (result.existingArticle) {
        setError(`A KB article already exists for this ticket: "${result.existingArticle.title}"`);
      }
    } catch (err) {
      console.error("Error fetching article preview:", err);
      setError(err.message || "Failed to load article preview");
    } finally {
      setPreviewLoading(false);
    }
  };

  const handleCreate = async () => {
    console.log("handleCreate called - articleData:", articleData);
    
    if (!articleData?.title || !articleData?.content) {
      setError("Title and content are required");
      console.error("Validation failed - missing title or content", { title: articleData?.title, hasContent: !!articleData?.content });
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const requestBody = {
        ticketId,
        articleData,
        source: ticketSource === "Solman" ? "solman_tickets" : "ticket_details",
      };
      
      console.log("Creating KB article - request body:", requestBody);
      
      const response = await fetch("/api/knowledge-base/articles/from-ticket", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(requestBody),
      });

      const result = await response.json();
      
      console.log("API response:", { status: response.status, ok: response.ok, result });

      if (!response.ok) {
        console.error("API error:", result);
        throw new Error(result.error || result.details || "Failed to create KB article");
      }

      console.log("KB article created successfully:", result.article);

      // Success - call onSuccess callback and close
      if (onSuccess) {
        onSuccess(result.article);
      }
      // Close modal after a brief delay to ensure state updates
      setTimeout(() => {
        onClose();
      }, 100);
    } catch (err) {
      console.error("Error creating KB article:", err);
      
      // Check if it's a network/connection error
      if (err.message?.includes('Failed to fetch') || err.message?.includes('ERR_CONNECTION')) {
        setError("Connection error: Unable to reach the server. Please check your internet connection and try again.");
      } else {
        setError(err.message || "Failed to create KB article. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  const addTag = () => {
    if (tagInput.trim() && !articleData?.tags?.includes(tagInput.trim())) {
      setArticleData({
        ...articleData,
        tags: [...(articleData.tags || []), tagInput.trim()],
      });
      setTagInput("");
    }
  };

  const removeTag = (tag) => {
    setArticleData({
      ...articleData,
      tags: articleData.tags?.filter((t) => t !== tag) || [],
    });
  };

  const categories = [
    "General",
    "Network",
    "Software",
    "Hardware",
    "Account",
    "Security",
    "Email",
    "Database",
  ];

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 bg-black/20 backdrop-blur-sm flex items-center justify-center z-50 p-4">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.95 }}
          className="bg-white rounded-2xl shadow-xl max-w-5xl w-full max-h-[90vh] overflow-hidden flex flex-col"
        >
          {/* Header */}
          <div className="p-6 border-b border-gray-200 bg-white flex items-center justify-between">
            <div className="flex items-center gap-3">
              <BookOpen className="w-6 h-6 text-blue-600" />
              <div>
                <h2 className="text-2xl font-bold text-gray-900">
                  Create Knowledge Base Article
                </h2>
                {ticketInfo && (
                  <p className="text-sm text-gray-600 mt-1">
                    From Ticket #{ticketInfo.id}: {ticketInfo.title}
                  </p>
                )}
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-2 hover:bg-gray-100 rounded-lg transition-colors text-gray-600 hover:text-gray-900"
              title="Close"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Content */}
          <div className="flex-1 overflow-y-auto p-6 bg-white">
            {previewLoading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
                <p className="ml-3 text-gray-600">Generating article preview...</p>
              </div>
            ) : error && !articleData ? (
              <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-red-700">
                <p className="font-medium">Error</p>
                <p className="text-sm mt-1">{error}</p>
              </div>
            ) : articleData ? (
              <div className="space-y-6">
                {error && (
                  <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 text-yellow-800">
                    <p className="text-sm">{error}</p>
                  </div>
                )}

                {/* Toggle View/Edit Mode */}
                <div className="flex justify-end">
                  <button
                    onClick={() => setViewMode(!viewMode)}
                    className="px-4 py-2 text-sm font-medium rounded-lg transition-colors border border-gray-300 hover:bg-gray-50 text-gray-700 flex items-center gap-2"
                  >
                    {viewMode ? (
                      <>
                        <Edit className="w-4 h-4" />
                        Edit Mode
                      </>
                    ) : (
                      <>
                        <Eye className="w-4 h-4" />
                        Preview
                      </>
                    )}
                  </button>
                </div>

                {viewMode ? (
                  /* Preview Mode */
                  <div className="prose prose-lg max-w-none space-y-4">
                    <h1 className="text-3xl font-bold text-gray-900">
                      {articleData.title}
                    </h1>
                    {articleData.summary && (
                      <div className="bg-blue-50 border-l-4 border-blue-500 p-4 rounded-r-lg">
                        <p className="text-gray-700 font-medium mb-1">Summary</p>
                        <p className="text-gray-600">{articleData.summary}</p>
                      </div>
                    )}
                    <div className="border-t border-gray-200 pt-6">
                      <div
                        className="text-gray-900 whitespace-pre-wrap"
                        dangerouslySetInnerHTML={{
                          __html: articleData.content.replace(/\n/g, "<br />"),
                        }}
                      />
                    </div>
                  </div>
                ) : (
                  /* Edit Mode */
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Title *
                      </label>
                      <input
                        type="text"
                        value={articleData.title || ""}
                        onChange={(e) =>
                          setArticleData({ ...articleData, title: e.target.value })
                        }
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white text-gray-900 placeholder:text-gray-400"
                        placeholder="Article title"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Summary
                      </label>
                      <textarea
                        value={articleData.summary || ""}
                        onChange={(e) =>
                          setArticleData({ ...articleData, summary: e.target.value })
                        }
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white text-gray-900 placeholder:text-gray-400"
                        rows="3"
                        placeholder="Brief summary (shown in search results)"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Content *
                      </label>
                      <textarea
                        value={articleData.content || ""}
                        onChange={(e) =>
                          setArticleData({ ...articleData, content: e.target.value })
                        }
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono text-sm bg-white text-gray-900 placeholder:text-gray-400"
                        rows="12"
                        placeholder="Article content (supports Markdown)"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Category
                        </label>
                        <select
                          value={articleData.category || "General"}
                          onChange={(e) =>
                            setArticleData({ ...articleData, category: e.target.value })
                          }
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white text-gray-900"
                        >
                          {categories.map((cat) => (
                            <option key={cat} value={cat}>
                              {cat}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Status
                        </label>
                        <select
                          value={articleData.status || "draft"}
                          onChange={(e) =>
                            setArticleData({ ...articleData, status: e.target.value })
                          }
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white text-gray-900"
                        >
                          <option value="draft">Draft</option>
                          <option value="published">Published</option>
                          <option value="archived">Archived</option>
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Tags
                      </label>
                      <div className="flex gap-2 mb-2">
                        <input
                          type="text"
                          value={tagInput}
                          onChange={(e) => setTagInput(e.target.value)}
                          onKeyPress={(e) =>
                            e.key === "Enter" &&
                            (e.preventDefault(), addTag())
                          }
                          className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white text-gray-900 placeholder:text-gray-400"
                          placeholder="Add a tag and press Enter"
                        />
                        <button
                          onClick={addTag}
                          className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors"
                        >
                          Add
                        </button>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {articleData.tags?.map((tag) => (
                          <span
                            key={tag}
                            className="px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-sm flex items-center gap-2"
                          >
                            {tag}
                            <button
                              onClick={() => removeTag(tag)}
                              className="hover:text-blue-600"
                            >
                              ×
                            </button>
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            ) : null}
          </div>

          {/* Footer */}
          <div className="p-6 border-t border-gray-200 flex justify-end gap-3 bg-white">
            <button
              onClick={onClose}
              disabled={loading}
              className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors text-gray-700 disabled:opacity-50"
            >
              Cancel
            </button>
            {articleData && (
              <button
                onClick={handleCreate}
                disabled={
                  loading ||
                  !articleData.title ||
                  !articleData.content ||
                  previewLoading
                }
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Creating...
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4" />
                    Create Article
                  </>
                )}
              </button>
            )}
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}

