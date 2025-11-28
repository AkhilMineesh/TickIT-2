"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  BookOpen,
  Search,
  Tag,
  Calendar,
  Eye,
  Star,
  ExternalLink,
} from "lucide-react";
import { getUser } from "@/lib/auth";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export default function EmployeeKnowledgeBasePage() {
  const router = useRouter();
  const [articles, setArticles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [user, setUser] = useState(null);
  const [mounted, setMounted] = useState(false);
  const [favoriteIds, setFavoriteIds] = useState([]);

  const categories = [
    "General",
    "Network",
    "Software",
    "Hardware",
    "Account",
    "Security",
  ];

  useEffect(() => {
    setMounted(true);
    const currentUser = getUser();
    setUser(currentUser);

    // Load favorites
    if (currentUser) {
      const favoritesKey = `kb_favorites_${
        currentUser.user_id || currentUser.email
      }`;
      const storedFavorites = localStorage.getItem(favoritesKey);
      const ids = storedFavorites ? JSON.parse(storedFavorites) : [];
      setFavoriteIds(ids);
    }
  }, []);

  useEffect(() => {
    if (mounted) {
      fetchArticles();
    }
  }, [mounted, selectedCategory]);

  const fetchArticles = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      params.append("status", "published"); // Only show published articles
      params.append("limit", "1000"); // Fetch up to 1000 articles (effectively all)
      if (selectedCategory !== "all") {
        params.append("category", selectedCategory);
      }

      const response = await fetch(`/api/knowledge-base/articles?${params}`);
      const result = await response.json();

      if (result.success) {
        setArticles(result.articles || []);
      } else {
        console.error(
          "Error fetching articles:",
          result.error || "Unknown error"
        );
        setArticles([]);
      }
    } catch (error) {
      console.error("Error fetching articles:", error);
      setArticles([]);
    } finally {
      setLoading(false);
    }
  };

  const handleToggleFavorite = (articleId) => {
    if (!user) return;

    try {
      const favoritesKey = `kb_favorites_${user.user_id || user.email}`;
      const storedFavorites = localStorage.getItem(favoritesKey);
      const favoriteIds = storedFavorites ? JSON.parse(storedFavorites) : [];

      let updatedFavorites;
      if (favoriteIds.includes(articleId)) {
        updatedFavorites = favoriteIds.filter((id) => id !== articleId);
      } else {
        updatedFavorites = [...favoriteIds, articleId];
      }

      localStorage.setItem(favoritesKey, JSON.stringify(updatedFavorites));
      setFavoriteIds(updatedFavorites);
    } catch (error) {
      console.error("Error toggling favorite:", error);
    }
  };

  const filteredArticles = articles.filter((article) => {
    if (!searchQuery) return true;
    const query = searchQuery.toLowerCase();
    return (
      article.title?.toLowerCase().includes(query) ||
      article.summary?.toLowerCase().includes(query) ||
      article.content?.toLowerCase().includes(query) ||
      article.category?.toLowerCase().includes(query) ||
      article.tags?.some((tag) => tag?.toLowerCase().includes(query))
    );
  });

  const formatDate = (dateString) => {
    if (!dateString) return "N/A";
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
      });
    } catch {
      return "N/A";
    }
  };

  if (!mounted || loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
          <p className="mt-2 text-gray-500">Loading knowledge base...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-1 flex-col p-6 gap-4 overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <BookOpen className="w-6 h-6" />
            Knowledge Base
          </h1>
          <p className="text-muted-foreground mt-1">
            Browse all available support articles and documentation
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-4 mb-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
          <Input
            type="text"
            placeholder="Search articles..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10 h-10 rounded-lg border-gray-300 focus:border-gray-400 focus:ring-gray-400"
          />
        </div>
        <Select value={selectedCategory} onValueChange={setSelectedCategory}>
          <SelectTrigger className="w-full sm:w-[200px] h-10">
            <SelectValue placeholder="All Categories" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Categories</SelectItem>
            {categories.map((cat) => (
              <SelectItem key={cat} value={cat}>
                {cat}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Articles Count */}
      <div className="text-sm text-muted-foreground mb-2">
        {filteredArticles.length} article
        {filteredArticles.length !== 1 ? "s" : ""} found
      </div>

      {/* Articles Grid */}
      <div className="flex-1 overflow-y-auto">
        {filteredArticles.length === 0 ? (
          <div className="flex items-center justify-center h-64">
            <div className="text-center">
              <BookOpen className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
              <p className="text-muted-foreground">
                {searchQuery || selectedCategory !== "all"
                  ? "No articles match your search criteria"
                  : "No articles available"}
              </p>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredArticles.map((article, index) => {
              const isFavorite = favoriteIds.includes(article.id);

              return (
                <motion.div
                  key={article.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.05 }}
                >
                  <Card className="h-full hover:shadow-md transition-shadow flex flex-col">
                    <CardHeader>
                      <div className="flex items-start justify-between gap-2">
                        <CardTitle className="text-lg line-clamp-2 flex-1">
                          {article.title}
                        </CardTitle>
                        <button
                          onClick={() => handleToggleFavorite(article.id)}
                          className={`p-1.5 rounded-lg transition-colors shrink-0 ${
                            isFavorite
                              ? "text-yellow-500 hover:text-yellow-600 hover:bg-yellow-50"
                              : "text-gray-400 hover:text-yellow-500 hover:bg-gray-50"
                          }`}
                          title={
                            isFavorite
                              ? "Remove from favorites"
                              : "Add to favorites"
                          }
                        >
                          <Star
                            className={`w-4 h-4 ${
                              isFavorite ? "fill-current" : ""
                            }`}
                          />
                        </button>
                      </div>
                      {article.summary && (
                        <CardDescription className="line-clamp-2">
                          {article.summary}
                        </CardDescription>
                      )}
                    </CardHeader>
                    <CardContent className="flex-1 flex flex-col">
                      <div className="space-y-3 flex-1">
                        {article.category && (
                          <div className="flex items-center gap-2">
                            <Tag className="w-4 h-4 text-gray-400" />
                            <Badge variant="outline" className="text-xs">
                              {article.category}
                            </Badge>
                          </div>
                        )}

                        {article.tags && article.tags.length > 0 && (
                          <div className="flex flex-wrap gap-1">
                            {article.tags.slice(0, 3).map((tag, idx) => (
                              <Badge
                                key={idx}
                                variant="secondary"
                                className="text-xs"
                              >
                                {tag}
                              </Badge>
                            ))}
                            {article.tags.length > 3 && (
                              <Badge variant="secondary" className="text-xs">
                                +{article.tags.length - 3}
                              </Badge>
                            )}
                          </div>
                        )}

                        <div className="flex items-center justify-between text-xs text-gray-500 pt-2 border-t">
                          <div className="flex items-center gap-4">
                            {article.view_count !== undefined && (
                              <div className="flex items-center gap-1">
                                <Eye className="w-3 h-3" />
                                <span>{article.view_count || 0}</span>
                              </div>
                            )}
                            <div className="flex items-center gap-1">
                              <Calendar className="w-3 h-3" />
                              <span>{formatDate(article.updated_at)}</span>
                            </div>
                          </div>
                        </div>

                        <Button
                          variant="outline"
                          size="sm"
                          className="w-full mt-auto"
                          onClick={() => router.push(`/kb/${article.id}`)}
                        >
                          <ExternalLink className="w-4 h-4 mr-2" />
                          Read Article
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
