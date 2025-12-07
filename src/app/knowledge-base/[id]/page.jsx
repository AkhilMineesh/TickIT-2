"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import ReactMarkdown from "react-markdown";
import {
  ArrowLeft,
  BookOpen,
  Tag,
  Calendar,
  Star,
  AlertCircle,
  CheckCircle,
  XCircle,
  Info,
  Settings,
  User,
  Monitor,
  Network,
  Shield,
  FileText,
  ExternalLink,
  Clock,
  Target,
  TrendingUp,
  AlertTriangle,
} from "lucide-react";
import { supabase } from "@/lib/supabaseClient";
import { getUser } from "@/lib/auth";

export default function KnowledgeBaseArticlePage() {
  const params = useParams();
  const router = useRouter();
  const articleId = params?.id;

  const [article, setArticle] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isFavorite, setIsFavorite] = useState(false);
  const [user, setUser] = useState(null);

  useEffect(() => {
    if (!articleId) {
      setError("Article ID is required");
      setLoading(false);
      return;
    }

    async function fetchArticle() {
      try {
        const { data, error: fetchError } = await supabase
          .from("knowledge_articles")
          .select("*")
          .eq("id", articleId)
          .eq("status", "published")
          .single();

        if (fetchError) {
          throw fetchError;
        }

        if (!data) {
          throw new Error("Article not found");
        }

        setArticle(data);
      } catch (err) {
        console.error("Error fetching article:", err);
        setError(err.message || "Failed to load article");
      } finally {
        setLoading(false);
      }
    }

    fetchArticle();
  }, [articleId]);

  useEffect(() => {
    const currentUser = getUser();
    setUser(currentUser);
    if (currentUser && articleId) {
      // Check if article is favorited
      const favoritesKey = `kb_favorites_${
        currentUser.user_id || currentUser.email
      }`;
      const storedFavorites = localStorage.getItem(favoritesKey);
      const favoriteIds = storedFavorites ? JSON.parse(storedFavorites) : [];
      setIsFavorite(favoriteIds.includes(articleId));
    }
  }, [articleId]);

  const formatDate = (dateString) => {
    if (!dateString) return "Unknown";
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  const handleToggleFavorite = () => {
    if (!user || !articleId) return;

    try {
      const favoritesKey = `kb_favorites_${user.user_id || user.email}`;
      const storedFavorites = localStorage.getItem(favoritesKey);
      const favoriteIds = storedFavorites ? JSON.parse(storedFavorites) : [];

      if (isFavorite) {
        // Remove from favorites
        const updatedFavorites = favoriteIds.filter((id) => id !== articleId);
        localStorage.setItem(favoritesKey, JSON.stringify(updatedFavorites));
        setIsFavorite(false);
      } else {
        // Add to favorites
        const updatedFavorites = [...favoriteIds, articleId];
        localStorage.setItem(favoritesKey, JSON.stringify(updatedFavorites));
        setIsFavorite(true);
      }
    } catch (error) {
      console.error("Error toggling favorite:", error);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading article...</p>
        </div>
      </div>
    );
  }

  if (error || !article) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center max-w-md mx-auto p-8">
          <div className="text-red-500 text-6xl mb-4">⚠️</div>
          <h1 className="text-2xl font-bold text-gray-900 mb-2">
            Article Not Found
          </h1>
          <p className="text-gray-600 mb-6">
            {error ||
              "The article you're looking for doesn't exist or is not published."}
          </p>
          <button
            onClick={() => router.push("/knowledge-base")}
            className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors cursor-pointer"
            title="Go Back"
            type="button"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Go Back to Knowledge Base
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
      {/* Header with back button */}
      <div className="mb-6">
        <button
          onClick={() => router.push("/knowledge-base")}
          className="inline-flex items-center text-sm text-gray-600 hover:text-gray-900 mb-4 transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Knowledge Base
        </button>
        <div className="flex items-center gap-2 text-sm text-gray-500 mb-2">
          <BookOpen className="w-4 h-4" />
          <span>Knowledge Base</span>
          <span>/</span>
          <span>{article.category || "General"}</span>
        </div>
      </div>

      {/* Article Content */}
      <article className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 sm:p-8">
        {/* Article Header */}
        <header className="mb-8 pb-6 border-b border-gray-200">
          <div className="flex items-start justify-between gap-4 mb-4">
            <h1 className="text-3xl font-bold text-gray-900 flex-1">
              {article.title}
            </h1>
            {user && (
              <button
                onClick={handleToggleFavorite}
                className={`p-2 rounded-lg transition-colors flex-shrink-0 cursor-pointer ${
                  isFavorite
                    ? "text-yellow-500 bg-yellow-50 hover:bg-yellow-100"
                    : "text-gray-400 hover:text-yellow-500 hover:bg-gray-50"
                }`}
                title={
                  isFavorite ? "Remove from favorites" : "Add to favorites"
                }
              >
                <Star
                  className={`w-6 h-6 ${isFavorite ? "fill-current" : ""}`}
                />
              </button>
            )}
          </div>

          {article.summary && (
            <p className="text-lg text-gray-600 mb-4">{article.summary}</p>
          )}

          <div className="flex flex-wrap items-center gap-4 text-sm text-gray-500">
            <div className="flex items-center gap-2">
              <Tag className="w-4 h-4" />
              <span className="px-2 py-1 bg-blue-100 text-blue-700 rounded">
                {article.category || "General"}
              </span>
            </div>

            {article.priority && (
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4" />
                <span className="px-2 py-1 bg-orange-100 text-orange-700 rounded">
                  {article.priority}
                </span>
              </div>
            )}

            {article.complexity && (
              <div className="flex items-center gap-2">
                <Target className="w-4 h-4" />
                <span className="px-2 py-1 bg-purple-100 text-purple-700 rounded">
                  {article.complexity}
                </span>
              </div>
            )}

            {article.tags && article.tags.length > 0 && (
              <div className="flex items-center gap-2">
                <span className="font-medium">Tags:</span>
                <div className="flex flex-wrap gap-2">
                  {article.tags.map((tag, index) => (
                    <span
                      key={index}
                      className="px-2 py-1 bg-gray-100 text-gray-700 rounded text-xs"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            )}

            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4" />
              <span>Published {formatDate(article.created_at)}</span>
            </div>

            {article.view_count !== undefined && article.view_count > 0 && (
              <div className="flex items-center gap-2">
                <TrendingUp className="w-4 h-4" />
                <span>{article.view_count} views</span>
              </div>
            )}
          </div>
        </header>

        {/* Enhanced Article Body with All Sections */}
        <div className="space-y-8">
          {/* Problem Summary Section */}
          {article.problem_summary && (
            <section className="bg-red-50 border-l-4 border-red-500 p-4 rounded-r-lg">
              <div className="flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
                <div>
                  <h3 className="font-semibold text-red-900 mb-2">Problem Summary</h3>
                  <p className="text-red-800">{article.problem_summary}</p>
                </div>
              </div>
            </section>
          )}

          {/* Symptoms Section */}
          {article.symptoms && article.symptoms.length > 0 && (
            <section className="border border-gray-200 rounded-lg p-6">
              <div className="flex items-center gap-2 mb-4">
                <AlertTriangle className="w-5 h-5 text-orange-600" />
                <h2 className="text-xl font-bold text-gray-900">Symptoms</h2>
              </div>
              <ul className="space-y-2">
                {article.symptoms.map((symptom, index) => (
                  <li key={index} className="flex items-start gap-2 text-gray-700">
                    <span className="text-orange-600 mt-1">•</span>
                    <span>{symptom}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {/* Error Messages Section */}
          {article.error_messages && (
            <section className="bg-gray-50 border border-gray-200 rounded-lg p-6">
              <div className="flex items-center gap-2 mb-4">
                <XCircle className="w-5 h-5 text-red-600" />
                <h2 className="text-xl font-bold text-gray-900">Error Messages</h2>
              </div>
              <div className="bg-white border border-red-200 rounded p-4 font-mono text-sm text-red-800">
                {article.error_messages}
              </div>
            </section>
          )}

          {/* Environment Details Section */}
          {(article.affected_systems?.length > 0 ||
            article.os_versions?.length > 0 ||
            article.software_versions?.length > 0 ||
            article.network_environment ||
            article.user_role ||
            article.device_info) && (
            <section className="border border-gray-200 rounded-lg p-6">
              <div className="flex items-center gap-2 mb-4">
                <Settings className="w-5 h-5 text-blue-600" />
                <h2 className="text-xl font-bold text-gray-900">Environment Details</h2>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {article.affected_systems && article.affected_systems.length > 0 && (
                  <div>
                    <h3 className="font-semibold text-gray-700 mb-2 flex items-center gap-2">
                      <Monitor className="w-4 h-4" />
                      Affected Systems
                    </h3>
                    <ul className="space-y-1">
                      {article.affected_systems.map((system, index) => (
                        <li key={index} className="text-sm text-gray-600">
                          • {system}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {article.os_versions && article.os_versions.length > 0 && (
                  <div>
                    <h3 className="font-semibold text-gray-700 mb-2 flex items-center gap-2">
                      <Settings className="w-4 h-4" />
                      OS Versions
                    </h3>
                    <ul className="space-y-1">
                      {article.os_versions.map((os, index) => (
                        <li key={index} className="text-sm text-gray-600">
                          • {os}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {article.software_versions && article.software_versions.length > 0 && (
                  <div>
                    <h3 className="font-semibold text-gray-700 mb-2 flex items-center gap-2">
                      <FileText className="w-4 h-4" />
                      Software Versions
                    </h3>
                    <ul className="space-y-1">
                      {article.software_versions.map((software, index) => (
                        <li key={index} className="text-sm text-gray-600">
                          • {software}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {article.network_environment && (
                  <div>
                    <h3 className="font-semibold text-gray-700 mb-2 flex items-center gap-2">
                      <Network className="w-4 h-4" />
                      Network Environment
                    </h3>
                    <p className="text-sm text-gray-600">{article.network_environment}</p>
                  </div>
                )}

                {article.user_role && (
                  <div>
                    <h3 className="font-semibold text-gray-700 mb-2 flex items-center gap-2">
                      <User className="w-4 h-4" />
                      User Role
                    </h3>
                    <p className="text-sm text-gray-600">{article.user_role}</p>
                  </div>
                )}

                {article.device_info && (
                  <div>
                    <h3 className="font-semibold text-gray-700 mb-2 flex items-center gap-2">
                      <Monitor className="w-4 h-4" />
                      Device Information
                    </h3>
                    <p className="text-sm text-gray-600">{article.device_info}</p>
                  </div>
                )}
              </div>
            </section>
          )}

          {/* Troubleshooting History Section */}
          {article.troubleshooting && (
            <section className="border border-gray-200 rounded-lg p-6">
              <div className="flex items-center gap-2 mb-4">
                <Clock className="w-5 h-5 text-yellow-600" />
                <h2 className="text-xl font-bold text-gray-900">Troubleshooting History</h2>
              </div>
              <div className="space-y-4">
                {Array.isArray(article.troubleshooting) &&
                  article.troubleshooting.map((attempt, index) => (
                    <div
                      key={index}
                      className="border-l-4 border-yellow-400 bg-yellow-50 p-4 rounded-r-lg"
                    >
                      <div className="flex items-start justify-between mb-2">
                        <h3 className="font-semibold text-gray-900">
                          Attempt {index + 1}: {attempt.attempt || "Troubleshooting Step"}
                        </h3>
                        <span
                          className={`px-2 py-1 rounded text-xs font-medium ${
                            attempt.result === "Success"
                              ? "bg-green-100 text-green-700"
                              : attempt.result === "Failed"
                              ? "bg-red-100 text-red-700"
                              : "bg-yellow-100 text-yellow-700"
                          }`}
                        >
                          {attempt.result || "Unknown"}
                        </span>
                      </div>
                      {attempt.diagnostic_steps && Array.isArray(attempt.diagnostic_steps) && (
                        <div className="mt-2">
                          <p className="text-sm font-medium text-gray-700 mb-1">
                            Diagnostic Steps:
                          </p>
                          <ul className="list-disc list-inside space-y-1 text-sm text-gray-600">
                            {attempt.diagnostic_steps.map((step, stepIndex) => (
                              <li key={stepIndex}>{step}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                      {attempt.timestamp && (
                        <p className="text-xs text-gray-500 mt-2">
                          {new Date(attempt.timestamp).toLocaleString()}
                        </p>
                      )}
                    </div>
                  ))}
              </div>
            </section>
          )}

          {/* Root Cause Analysis Section */}
          {(article.root_cause || article.contributing_factors) && (
            <section className="bg-blue-50 border-l-4 border-blue-500 p-6 rounded-r-lg">
              <div className="flex items-center gap-2 mb-4">
                <Info className="w-5 h-5 text-blue-600" />
                <h2 className="text-xl font-bold text-gray-900">Root Cause Analysis</h2>
              </div>
              {article.root_cause && (
                <div className="mb-4">
                  <h3 className="font-semibold text-gray-900 mb-2">Root Cause</h3>
                  <p className="text-gray-700">{article.root_cause}</p>
                </div>
              )}
              {article.contributing_factors && (
                <div>
                  <h3 className="font-semibold text-gray-900 mb-2">Contributing Factors</h3>
                  <p className="text-gray-700">{article.contributing_factors}</p>
                </div>
              )}
            </section>
          )}

          {/* Resolution Steps Section */}
          {article.resolution_steps && article.resolution_steps.length > 0 && (
            <section className="border border-gray-200 rounded-lg p-6">
              <div className="flex items-center gap-2 mb-4">
                <CheckCircle className="w-5 h-5 text-green-600" />
                <h2 className="text-xl font-bold text-gray-900">Resolution Steps</h2>
              </div>
              <ol className="space-y-4">
                {article.resolution_steps.map((step, index) => (
                  <li key={index} className="flex gap-4">
                    <div className="flex-shrink-0 w-8 h-8 bg-green-100 text-green-700 rounded-full flex items-center justify-center font-bold">
                      {index + 1}
                    </div>
                    <div className="flex-1">
                      <div className="prose prose-sm max-w-none">
                        <ReactMarkdown>{step}</ReactMarkdown>
                      </div>
                    </div>
                  </li>
                ))}
              </ol>
            </section>
          )}

          {/* Verification Steps Section */}
          {article.verification_steps && article.verification_steps.length > 0 && (
            <section className="bg-green-50 border border-green-200 rounded-lg p-6">
              <div className="flex items-center gap-2 mb-4">
                <CheckCircle className="w-5 h-5 text-green-600" />
                <h2 className="text-xl font-bold text-gray-900">Verification Steps</h2>
              </div>
              <ul className="space-y-2">
                {article.verification_steps.map((step, index) => (
                  <li key={index} className="flex items-start gap-2 text-gray-700">
                    <CheckCircle className="w-4 h-4 text-green-600 flex-shrink-0 mt-0.5" />
                    <span>{step}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {/* Conversation Analysis Section */}
          {(article.conversation_user_issue ||
            article.conversation_support_summary ||
            article.conversation_resolution_path ||
            article.user_confirmation) && (
            <section className="border border-gray-200 rounded-lg p-6">
              <div className="flex items-center gap-2 mb-4">
                <FileText className="w-5 h-5 text-purple-600" />
                <h2 className="text-xl font-bold text-gray-900">Conversation Analysis</h2>
              </div>
              <div className="space-y-4">
                {article.conversation_user_issue && (
                  <div className="bg-gray-50 p-4 rounded-lg">
                    <h3 className="font-semibold text-gray-900 mb-2 flex items-center gap-2">
                      <User className="w-4 h-4" />
                      User-Reported Issue
                    </h3>
                    <p className="text-gray-700 text-sm">{article.conversation_user_issue}</p>
                  </div>
                )}

                {article.conversation_support_summary && (
                  <div className="bg-blue-50 p-4 rounded-lg">
                    <h3 className="font-semibold text-gray-900 mb-2 flex items-center gap-2">
                      <Info className="w-4 h-4" />
                      Support Interaction Summary
                    </h3>
                    <p className="text-gray-700 text-sm">{article.conversation_support_summary}</p>
                  </div>
                )}

                {article.conversation_resolution_path && (
                  <div className="bg-green-50 p-4 rounded-lg">
                    <h3 className="font-semibold text-gray-900 mb-2 flex items-center gap-2">
                      <CheckCircle className="w-4 h-4" />
                      Resolution Path
                    </h3>
                    <p className="text-gray-700 text-sm">{article.conversation_resolution_path}</p>
                  </div>
                )}

                {article.user_confirmation && (
                  <div className="bg-green-100 border-l-4 border-green-500 p-4 rounded-r-lg">
                    <h3 className="font-semibold text-gray-900 mb-2 flex items-center gap-2">
                      <CheckCircle className="w-4 h-4" />
                      User Confirmation
                    </h3>
                    <p className="text-gray-700 text-sm italic">"{article.user_confirmation}"</p>
                  </div>
                )}
              </div>
            </section>
          )}

          {/* Prevention & Best Practices Section */}
          {(article.prevention || article.best_practices) && (
            <section className="border border-gray-200 rounded-lg p-6">
              <div className="flex items-center gap-2 mb-4">
                <Shield className="w-5 h-5 text-indigo-600" />
                <h2 className="text-xl font-bold text-gray-900">Prevention & Best Practices</h2>
              </div>
              {article.prevention && (
                <div className="mb-4">
                  <h3 className="font-semibold text-gray-900 mb-2">Prevention Measures</h3>
                  <div className="prose prose-sm max-w-none">
                    <ReactMarkdown>{article.prevention}</ReactMarkdown>
                  </div>
                </div>
              )}
              {article.best_practices && (
                <div>
                  <h3 className="font-semibold text-gray-900 mb-2">Best Practices</h3>
                  <div className="prose prose-sm max-w-none">
                    <ReactMarkdown>{article.best_practices}</ReactMarkdown>
                  </div>
                </div>
              )}
            </section>
          )}

          {/* Main Content Section */}
          {article.content && (
            <section className="border border-gray-200 rounded-lg p-6">
              <h2 className="text-xl font-bold text-gray-900 mb-4">Detailed Content</h2>
              <div className="prose prose-lg max-w-none">
                <ReactMarkdown
                  components={{
                    h1: ({ node, ...props }) => (
                      <h1
                        className="text-2xl font-bold text-gray-900 mt-6 mb-3"
                        {...props}
                      />
                    ),
                    h2: ({ node, ...props }) => (
                      <h2
                        className="text-xl font-bold text-gray-900 mt-5 mb-2"
                        {...props}
                      />
                    ),
                    h3: ({ node, ...props }) => (
                      <h3
                        className="text-lg font-semibold text-gray-900 mt-4 mb-2"
                        {...props}
                      />
                    ),
                    p: ({ node, ...props }) => (
                      <p
                        className="text-gray-700 leading-relaxed mb-3"
                        {...props}
                      />
                    ),
                    ul: ({ node, ...props }) => (
                      <ul className="list-disc ml-6 mb-3 space-y-1" {...props} />
                    ),
                    ol: ({ node, ...props }) => (
                      <ol className="list-decimal ml-6 mb-3 space-y-1" {...props} />
                    ),
                    li: ({ node, ...props }) => (
                      <li className="text-gray-700" {...props} />
                    ),
                    code: ({ node, inline, ...props }) => (
                      <code
                        className={`${
                          inline
                            ? "px-2 py-1 rounded bg-gray-100 text-gray-800 text-sm font-mono"
                            : "block p-4 rounded-lg bg-gray-100 text-gray-800 text-sm font-mono my-3 overflow-x-auto"
                        }`}
                        {...props}
                      />
                    ),
                    pre: ({ node, ...props }) => (
                      <pre
                        className="bg-gray-100 rounded-lg p-4 my-3 overflow-x-auto"
                        {...props}
                      />
                    ),
                    a: ({ node, ...props }) => (
                      <a
                        className="text-blue-600 hover:text-blue-700 underline"
                        target="_blank"
                        rel="noopener noreferrer"
                        {...props}
                      />
                    ),
                    blockquote: ({ node, ...props }) => (
                      <blockquote
                        className="border-l-4 border-blue-500 pl-4 my-3 italic text-gray-600"
                        {...props}
                      />
                    ),
                  }}
                >
                  {article.content}
                </ReactMarkdown>
              </div>
            </section>
          )}

          {/* Related Information Section */}
          {(article.related_articles?.length > 0 ||
            article.related_tickets?.length > 0 ||
            article.external_resources?.length > 0) && (
            <section className="border border-gray-200 rounded-lg p-6">
              <div className="flex items-center gap-2 mb-4">
                <FileText className="w-5 h-5 text-gray-600" />
                <h2 className="text-xl font-bold text-gray-900">Related Information</h2>
              </div>
              <div className="space-y-4">
                {article.related_tickets && article.related_tickets.length > 0 && (
                  <div>
                    <h3 className="font-semibold text-gray-700 mb-2">Related Tickets</h3>
                    <div className="flex flex-wrap gap-2">
                      {article.related_tickets.map((ticketId, index) => (
                        <button
                          key={index}
                          onClick={() => router.push(`/employee/tickets/${ticketId}`)}
                          className="px-3 py-1 bg-blue-100 text-blue-700 rounded hover:bg-blue-200 transition-colors cursor-pointer text-sm"
                        >
                          Ticket #{ticketId}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {article.related_articles && article.related_articles.length > 0 && (
                  <div>
                    <h3 className="font-semibold text-gray-700 mb-2">Related Articles</h3>
                    <div className="flex flex-wrap gap-2">
                      {article.related_articles.map((articleId, index) => (
                        <button
                          key={index}
                          onClick={() => window.open(`/knowledge-base/${articleId}`, '_blank')}
                          className="px-3 py-1 bg-gray-100 text-gray-700 rounded hover:bg-gray-200 transition-colors cursor-pointer text-sm"
                        >
                          View Article
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {article.external_resources && article.external_resources.length > 0 && (
                  <div>
                    <h3 className="font-semibold text-gray-700 mb-2">External Resources</h3>
                    <ul className="space-y-2">
                      {article.external_resources.map((resource, index) => {
                        // Handle both string URLs and object resources
                        const url = typeof resource === "string" ? resource : resource.url;
                        const title =
                          typeof resource === "string"
                            ? resource
                            : resource.title || resource.url;
                        return (
                          <li key={index}>
                            <a
                              href={url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-2 text-blue-600 hover:text-blue-700 underline text-sm cursor-pointer"
                            >
                              {title}
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                )}
              </div>
            </section>
          )}
        </div>
      </article>
    </div>
  );
}

