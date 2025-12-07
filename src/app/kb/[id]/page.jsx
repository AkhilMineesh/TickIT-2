"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import ReactMarkdown from "react-markdown";
import { ArrowLeft, BookOpen, Tag, Calendar, Star } from "lucide-react";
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
          .from("knowledge_base_articles")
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
            onClick={() => router.push("/kb")}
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

  return (
    <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
      {/* Header with back button */}
      <div className="mb-6">
        <button
          onClick={() => router.push("/kb")}
          className="inline-flex items-center text-sm text-gray-600 hover:text-gray-900 mb-4 transition-colors"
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
      <div>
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
                  className={`p-2 rounded-lg transition-colors flex-shrink-0 ${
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
            </div>
          </header>

          {/* Article Body */}
          <div className="prose prose-lg max-w-none">
            <ReactMarkdown
              components={{
                h1: ({ node, ...props }) => (
                  <h1
                    className="text-3xl font-bold text-gray-900 mt-8 mb-4"
                    {...props}
                  />
                ),
                h2: ({ node, ...props }) => (
                  <h2
                    className="text-2xl font-bold text-gray-900 mt-6 mb-3"
                    {...props}
                  />
                ),
                h3: ({ node, ...props }) => (
                  <h3
                    className="text-xl font-semibold text-gray-900 mt-4 mb-2"
                    {...props}
                  />
                ),
                p: ({ node, ...props }) => (
                  <p
                    className="text-gray-700 leading-relaxed mb-4"
                    {...props}
                  />
                ),
                ul: ({ node, ...props }) => (
                  <ul className="list-disc ml-6 mb-4 space-y-2" {...props} />
                ),
                ol: ({ node, ...props }) => (
                  <ol className="list-decimal ml-6 mb-4 space-y-2" {...props} />
                ),
                li: ({ node, ...props }) => (
                  <li className="text-gray-700" {...props} />
                ),
                code: ({ node, inline, ...props }) => (
                  <code
                    className={`${
                      inline
                        ? "px-2 py-1 rounded bg-gray-100 text-gray-800 text-sm font-mono"
                        : "block p-4 rounded-lg bg-gray-100 text-gray-800 text-sm font-mono my-4 overflow-x-auto"
                    }`}
                    {...props}
                  />
                ),
                pre: ({ node, ...props }) => (
                  <pre
                    className="bg-gray-100 rounded-lg p-4 my-4 overflow-x-auto"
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
                    className="border-l-4 border-blue-500 pl-4 my-4 italic text-gray-600"
                    {...props}
                  />
                ),
              }}
            >
              {article.content}
            </ReactMarkdown>
          </div>
        </article>
      </div>
    </div>
  );
}
