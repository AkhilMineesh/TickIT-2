"use client";

import { motion, AnimatePresence } from "framer-motion";
import { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import {
  Plus,
  Search,
  Edit,
  Trash2,
  Eye,
  Tag,
  BookOpen,
  RefreshCw,
  X,
} from "lucide-react";
import { getUser } from "@/lib/auth";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./ui/select";
import { Badge } from "./ui/badge";
import ReactMarkdown from "react-markdown";

export default function KnowledgeBaseContent() {
  const router = useRouter();
  const [articles, setArticles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [selectedStatus, setSelectedStatus] = useState("all");
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [viewingArticle, setViewingArticle] = useState(null);
  const [editingArticle, setEditingArticle] = useState(null);
  const [formData, setFormData] = useState({
    title: "",
    content: "",
    summary: "",
    category: "General",
    tags: [],
    status: "draft",
  });
  const [tagInput, setTagInput] = useState("");
  const [deleteConfirm, setDeleteConfirm] = useState(null);
  const [user, setUser] = useState(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    setUser(getUser());
  }, []);

  const canEditArticles = useMemo(() => {
    if (!user) return false;
    const role = user.role?.toLowerCase().replace(/\s+/g, "_") || "";
    const userId = user.user_id?.toLowerCase() || "";
    const isRoleAdmin =
      role === "admin" || role === "super_admin" || role === "super admin";
    const isUserIdAdmin = userId.startsWith("admin_");
    return isRoleAdmin || isUserIdAdmin;
  }, [user]);

  const categories = [
    "General",
    "Network",
    "Software",
    "Hardware",
    "Account",
    "Security",
  ];

  useEffect(() => {
    fetchArticles();
  }, [selectedCategory, selectedStatus]);

  const fetchArticles = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (selectedCategory !== "all")
        params.append("category", selectedCategory);
      if (selectedStatus !== "all") params.append("status", selectedStatus);

      const response = await fetch(`/api/knowledge-base/articles?${params}`);
      const result = await response.json();

      if (result.success) {
        setArticles(result.articles || []);
      }
    } catch (error) {
      console.error("Error fetching articles:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async () => {
    try {
      const response = await fetch("/api/knowledge-base/articles", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });
      const result = await response.json();
      if (result.success) {
        await fetchArticles();
        setShowCreateModal(false);
        resetForm();
      }
    } catch (error) {
      console.error("Error creating article:", error);
    }
  };

  const handleUpdate = async () => {
    if (!editingArticle) return;
    try {
      const response = await fetch(
        `/api/knowledge-base/articles/${editingArticle.id}`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(formData),
        }
      );
      const result = await response.json();
      if (result.success) {
        await fetchArticles();
        setShowCreateModal(false);
        setEditingArticle(null);
        resetForm();
      }
    } catch (error) {
      console.error("Error updating article:", error);
    }
  };

  const handleDelete = async (articleId) => {
    try {
      const response = await fetch(
        `/api/knowledge-base/articles/${articleId}`,
        {
          method: "DELETE",
        }
      );
      const result = await response.json();
      if (result.success) {
        await fetchArticles();
        setDeleteConfirm(null);
      }
    } catch (error) {
      console.error("Error deleting article:", error);
    }
  };

  const resetForm = () => {
    setFormData({
      title: "",
      content: "",
      summary: "",
      category: "General",
      tags: [],
      status: "draft",
    });
    setTagInput("");
    setEditingArticle(null);
    setViewingArticle(null);
  };

  const handleView = (article) => {
    setViewingArticle(article);
  };

  const addTag = () => {
    if (tagInput.trim() && !formData.tags.includes(tagInput.trim())) {
      setFormData({
        ...formData,
        tags: [...formData.tags, tagInput.trim()],
      });
      setTagInput("");
    }
  };

  const removeTag = (tag) => {
    setFormData({
      ...formData,
      tags: formData.tags.filter((t) => t !== tag),
    });
  };

  const filteredArticles = articles.filter((article) => {
    const matchesSearch =
      !searchQuery ||
      (() => {
        const query = searchQuery.toLowerCase();
        return (
          article.title?.toLowerCase().includes(query) ||
          article.content?.toLowerCase().includes(query) ||
          article.summary?.toLowerCase().includes(query) ||
          article.tags?.some((tag) => tag.toLowerCase().includes(query))
        );
      })();
    const matchesCategory =
      selectedCategory === "all" || article.category === selectedCategory;
    const matchesStatus =
      selectedStatus === "all" || article.status === selectedStatus;
    return matchesSearch && matchesCategory && matchesStatus;
  });

  return (
    <div className="flex-1 overflow-y-auto p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Page Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-foreground flex items-center gap-3">
              <BookOpen className="w-6 h-6 text-primary" />
              Knowledge Base
            </h1>
            <p className="text-muted-foreground mt-2 text-sm">
              Manage support articles and documentation
            </p>
          </div>
          {canEditArticles && (
            <Button
              onClick={() => {
                resetForm();
                setShowCreateModal(true);
              }}
              className="flex items-center gap-2"
            >
              <Plus className="w-4 h-4" />
              New Article
            </Button>
          )}
        </div>

        {/* Filters */}
        <Card>
          <CardContent className="p-4">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
                <Input
                  type="text"
                  placeholder="Search articles..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>
              <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                <SelectTrigger>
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
              <Select value={selectedStatus} onValueChange={setSelectedStatus}>
                <SelectTrigger>
                  <SelectValue placeholder="All Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="published">Published</SelectItem>
                  <SelectItem value="draft">Draft</SelectItem>
                  <SelectItem value="archived">Archived</SelectItem>
                </SelectContent>
              </Select>
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <BookOpen className="w-4 h-4" />
                <span>{filteredArticles.length} article(s)</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Articles Grid */}
        {loading ? (
          <Card>
            <CardContent className="flex justify-center items-center py-12">
              <RefreshCw className="w-8 h-8 animate-spin text-muted-foreground" />
            </CardContent>
          </Card>
        ) : filteredArticles.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12">
              <BookOpen className="w-16 h-16 text-muted-foreground mb-4" />
              <p className="text-lg font-medium text-foreground mb-1">
                No articles found
              </p>
              <p className="text-sm text-muted-foreground">
                {canEditArticles
                  ? "Create your first article to get started!"
                  : "Try adjusting your search or filters"}
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredArticles.map((article) => (
              <Card
                key={article.id}
                className="cursor-pointer hover:shadow-md transition-all relative group"
                onClick={() => handleView(article)}
              >
                <CardHeader>
                  <div className="flex items-start justify-between gap-2">
                    <CardTitle className="line-clamp-2 flex-1">
                      {article.title}
                    </CardTitle>
                    {canEditArticles && (
                      <div
                        className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-8 w-8 p-0"
                          onClick={(e) => {
                            e.stopPropagation();
                            setEditingArticle(article);
                            setFormData({
                              title: article.title || "",
                              content: article.content || "",
                              summary: article.summary || "",
                              category: article.category || "General",
                              tags: article.tags || [],
                              status: article.status || "draft",
                            });
                            setShowCreateModal(true);
                          }}
                        >
                          <Edit className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-8 w-8 p-0 text-destructive hover:text-destructive"
                          onClick={(e) => {
                            e.stopPropagation();
                            setDeleteConfirm(article);
                          }}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    )}
                  </div>
                </CardHeader>
                <CardContent>
                  {article.summary && (
                    <p className="text-sm text-muted-foreground mb-4 line-clamp-3">
                      {article.summary}
                    </p>
                  )}
                  <div className="flex items-center gap-3 flex-wrap">
                    <Badge variant="secondary">
                      {article.category || "General"}
                    </Badge>
                    <Badge
                      variant={
                        article.status === "published"
                          ? "default"
                          : article.status === "draft"
                          ? "outline"
                          : "secondary"
                      }
                      className={
                        article.status === "published"
                          ? "bg-green-100 text-green-800 hover:bg-green-100"
                          : article.status === "draft"
                          ? ""
                          : ""
                      }
                    >
                      {article.status}
                    </Badge>
                    {article.tags && article.tags.length > 0 && (
                      <div className="flex items-center gap-1">
                        <Tag className="w-3 h-3 text-muted-foreground" />
                        <span className="text-xs text-muted-foreground">
                          {article.tags.slice(0, 2).join(", ")}
                          {article.tags.length > 2 &&
                            ` +${article.tags.length - 2}`}
                        </span>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {/* View Article Modal */}
        {viewingArticle && (
          <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="bg-card border border-border rounded-2xl shadow-xl max-w-4xl w-full max-h-[90vh] overflow-hidden flex flex-col"
            >
              <div className="p-6 border-b border-border bg-card flex items-center justify-between shrink-0">
                <h2 className="text-2xl font-bold text-foreground">
                  Article Details
                </h2>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setViewingArticle(null)}
                >
                  <X className="w-5 h-5" />
                </Button>
              </div>
              <div className="p-6 bg-background overflow-y-auto flex-1">
                <div className="space-y-4">
                  <h1 className="text-2xl font-bold text-foreground mb-4">
                    {viewingArticle.title}
                  </h1>
                  {viewingArticle.summary && (
                    <div className="bg-muted border-l-4 border-primary p-4 mb-4 rounded-r-lg">
                      <p className="text-sm font-medium text-foreground mb-1">
                        Summary
                      </p>
                      <p className="text-sm text-muted-foreground">
                        {viewingArticle.summary}
                      </p>
                    </div>
                  )}
                  <div className="flex gap-4 mb-4 text-sm">
                    <Badge variant="outline">
                      Category: {viewingArticle.category || "General"}
                    </Badge>
                    <Badge
                      variant={
                        viewingArticle.status === "published"
                          ? "default"
                          : viewingArticle.status === "draft"
                          ? "outline"
                          : "secondary"
                      }
                      className={
                        viewingArticle.status === "published"
                          ? "bg-green-100 text-green-800 hover:bg-green-100"
                          : ""
                      }
                    >
                      {viewingArticle.status}
                    </Badge>
                  </div>
                  {viewingArticle.tags && viewingArticle.tags.length > 0 && (
                    <div className="flex flex-wrap gap-2 mb-4">
                      {viewingArticle.tags.map((tag) => (
                        <Badge key={tag} variant="secondary">
                          {tag}
                        </Badge>
                      ))}
                    </div>
                  )}
                  <div className="border-t border-border pt-6">
                    <div className="space-y-6">
                      <ReactMarkdown
                        components={{
                          h1: ({ node, ...props }) => (
                            <h1
                              className="text-2xl font-bold text-foreground mt-8 mb-4 first:mt-0 border-b-2 border-border pb-3"
                              {...props}
                            />
                          ),
                          h2: ({ node, ...props }) => (
                            <h2
                              className="text-xl font-bold text-foreground mt-6 mb-3 first:mt-0 border-b border-border pb-2"
                              {...props}
                            />
                          ),
                          h3: ({ node, ...props }) => (
                            <h3
                              className="text-lg font-bold text-foreground mt-5 mb-2.5 first:mt-0"
                              {...props}
                            />
                          ),
                          p: ({ node, ...props }) => (
                            <p
                              className="text-foreground leading-relaxed mb-4"
                              {...props}
                            />
                          ),
                          ul: ({ node, ...props }) => (
                            <ul
                              className="list-disc ml-6 mb-4 space-y-2 text-foreground"
                              {...props}
                            />
                          ),
                          ol: ({ node, ...props }) => (
                            <ol
                              className="list-decimal ml-6 mb-4 space-y-2 text-foreground"
                              {...props}
                            />
                          ),
                          li: ({ node, ...props }) => (
                            <li
                              className="text-foreground leading-relaxed"
                              {...props}
                            />
                          ),
                          strong: ({ node, ...props }) => (
                            <strong
                              className="text-foreground font-bold"
                              {...props}
                            />
                          ),
                          em: ({ node, ...props }) => (
                            <em className="text-foreground italic" {...props} />
                          ),
                          code: ({ node, inline, ...props }) =>
                            inline ? (
                              <code
                                className="text-foreground bg-muted px-2 py-1 rounded text-sm font-mono border border-border"
                                {...props}
                              />
                            ) : (
                              <code
                                className="block text-foreground bg-muted px-4 py-3 rounded-lg text-sm font-mono my-4 border border-border overflow-x-auto"
                                {...props}
                              />
                            ),
                          pre: ({ node, ...props }) => (
                            <pre
                              className="bg-muted border border-border rounded-lg p-4 my-4 overflow-x-auto text-sm font-mono"
                              {...props}
                            />
                          ),
                          blockquote: ({ node, ...props }) => (
                            <blockquote
                              className="border-l-4 border-primary pl-4 italic text-muted-foreground my-4 bg-muted py-3 rounded-r-lg"
                              {...props}
                            />
                          ),
                          a: ({ node, ...props }) => (
                            <a
                              className="text-primary hover:text-primary/80 underline underline-offset-2 font-medium transition-colors"
                              {...props}
                            />
                          ),
                        }}
                      >
                        {viewingArticle.content}
                      </ReactMarkdown>
                    </div>
                  </div>
                </div>
              </div>
              <div className="p-6 border-t border-border flex justify-end gap-3 bg-card shrink-0">
                <Button
                  variant="outline"
                  onClick={() => setViewingArticle(null)}
                >
                  Close
                </Button>
              </div>
            </motion.div>
          </div>
        )}

        {/* Create/Edit Modal */}
        <AnimatePresence>
          {showCreateModal && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4"
              onClick={() => {
                setShowCreateModal(false);
                resetForm();
              }}
            >
              <motion.div
                initial={{ scale: 0.95, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.95, opacity: 0 }}
                onClick={(e) => e.stopPropagation()}
                className="bg-card border border-border rounded-2xl shadow-xl max-w-3xl w-full max-h-[90vh] overflow-y-auto"
              >
                <div className="p-6">
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="text-2xl font-bold text-foreground">
                      {editingArticle ? "Edit Article" : "Create New Article"}
                    </h2>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setShowCreateModal(false);
                        resetForm();
                      }}
                    >
                      <X className="w-5 h-5" />
                    </Button>
                  </div>
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-foreground mb-1">
                        Title
                      </label>
                      <Input
                        type="text"
                        value={formData.title}
                        onChange={(e) =>
                          setFormData({ ...formData, title: e.target.value })
                        }
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-foreground mb-1">
                        Summary
                      </label>
                      <textarea
                        value={formData.summary}
                        onChange={(e) =>
                          setFormData({ ...formData, summary: e.target.value })
                        }
                        rows={2}
                        className="w-full px-3 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-ring bg-background text-foreground"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-foreground mb-1">
                        Content
                      </label>
                      <textarea
                        value={formData.content}
                        onChange={(e) =>
                          setFormData({ ...formData, content: e.target.value })
                        }
                        rows={10}
                        className="w-full px-3 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-ring bg-background text-foreground font-mono text-sm"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-foreground mb-1">
                          Category
                        </label>
                        <Select
                          value={formData.category}
                          onValueChange={(value) =>
                            setFormData({ ...formData, category: value })
                          }
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {categories.map((cat) => (
                              <SelectItem key={cat} value={cat}>
                                {cat}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-foreground mb-1">
                          Status
                        </label>
                        <Select
                          value={formData.status}
                          onValueChange={(value) =>
                            setFormData({ ...formData, status: value })
                          }
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="draft">Draft</SelectItem>
                            <SelectItem value="published">Published</SelectItem>
                            <SelectItem value="archived">Archived</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-foreground mb-1">
                        Tags
                      </label>
                      <div className="flex gap-2 mb-2">
                        <Input
                          type="text"
                          value={tagInput}
                          onChange={(e) => setTagInput(e.target.value)}
                          onKeyPress={(e) =>
                            e.key === "Enter" && (e.preventDefault(), addTag())
                          }
                          placeholder="Add tag and press Enter"
                          className="flex-1"
                        />
                        <Button onClick={addTag} variant="outline">
                          Add
                        </Button>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {formData.tags.map((tag, idx) => (
                          <Badge key={idx} variant="secondary" className="gap-1">
                            {tag}
                            <button
                              onClick={() => removeTag(tag)}
                              className="hover:text-foreground ml-1"
                            >
                              ×
                            </button>
                          </Badge>
                        ))}
                      </div>
                    </div>
                  </div>
                  <div className="flex justify-end gap-2 mt-6">
                    <Button
                      variant="outline"
                      onClick={() => {
                        setShowCreateModal(false);
                        resetForm();
                      }}
                    >
                      Cancel
                    </Button>
                    <Button
                      onClick={editingArticle ? handleUpdate : handleCreate}
                    >
                      {editingArticle ? "Update" : "Create"}
                    </Button>
                  </div>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Delete Confirmation Modal */}
        <AnimatePresence>
          {deleteConfirm && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4"
              onClick={() => setDeleteConfirm(null)}
            >
              <motion.div
                initial={{ scale: 0.95, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.95, opacity: 0 }}
                onClick={(e) => e.stopPropagation()}
                className="bg-card border border-border rounded-2xl shadow-xl p-6 max-w-md w-full"
              >
                <h3 className="text-lg font-bold text-foreground mb-2">
                  Delete Article
                </h3>
                <p className="text-muted-foreground mb-4">
                  Are you sure you want to delete "{deleteConfirm.title}"? This
                  action cannot be undone.
                </p>
                <div className="flex justify-end gap-2">
                  <Button
                    variant="outline"
                    onClick={() => setDeleteConfirm(null)}
                  >
                    Cancel
                  </Button>
                  <Button
                    variant="destructive"
                    onClick={() => handleDelete(deleteConfirm.id)}
                  >
                    Delete
                  </Button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
