import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
);

const KB_TABLE = "knowledge_base_articles";
const KB_INTERACTIONS_TABLE = "knowledge_base_interactions";

/**
 * Search knowledge base articles using full-text search
 * @param {string} query - Search query
 * @param {object} options - Search options
 * @returns {Promise<Array>} Array of matching articles with relevance scores
 */
export async function searchArticles(query, options = {}) {
  const { limit = 5, category = null, minRelevance = 0.3 } = options;

  if (!query || query.trim().length === 0) {
    return { articles: [], total: 0 };
  }

  try {
    // Build search query using PostgreSQL full-text search
    const searchTerms = query.trim().toLowerCase();

    // Split query into terms for better matching
    const searchWords = searchTerms.split(/\s+/).filter((w) => w.length > 2);
    const tsquery = searchWords.map((word) => `${word}:*`).join(" & ");

    // Start with base query - only published articles
    let dbQuery = supabase
      .from(KB_TABLE)
      .select("id, title, summary, content, category, tags, created_at")
      .eq("status", "published")
      .order("created_at", { ascending: false });

    // Apply category filter if provided
    if (category) {
      dbQuery = dbQuery.eq("category", category);
    }

    // Execute query
    const { data, error } = await dbQuery.limit(limit * 2); // Get more for relevance filtering

    if (error) {
      console.error("❌ KB search error:", error);
      return { articles: [], total: 0 };
    }

    console.log(
      `📚 KB Search: Found ${data?.length || 0} published articles in database`
    );

    if (!data || data.length === 0) {
      console.log("⚠️ No published articles found in KB");
      return { articles: [], total: 0 };
    }

    // Calculate relevance scores
    const articlesWithScores = data.map((article) => {
      let score = 0;
      const queryLower = query.toLowerCase();
      const titleLower = (article.title || "").toLowerCase();
      const contentLower = (article.content || "").toLowerCase();
      const summaryLower = (article.summary || "").toLowerCase();
      const tagsLower = (article.tags || [])
        .map((t) => t.toLowerCase())
        .join(" ");

      // Exact title match (highest priority - should always pass threshold)
      if (titleLower === queryLower) {
        score += 1.0; // Exact match gets full score
        console.log(
          `🎯 Exact title match found: "${article.title}" - Score: ${score}`
        );
      }
      // Title contains query (partial match)
      else if (titleLower.includes(queryLower)) {
        score += 0.6;
        console.log(
          `📌 Title contains query: "${article.title}" - Score: ${score}`
        );
      }
      // Query contains title (user query is more specific)
      else if (queryLower.includes(titleLower)) {
        score += 0.5;
        console.log(
          `📌 Query contains title: "${article.title}" - Score: ${score}`
        );
      }
      // Title word matches
      const titleWords = titleLower.split(/\s+/).filter((w) => w.length > 2);
      const queryWords = queryLower.split(/\s+/).filter((w) => w.length > 2);
      const titleMatches = titleWords.filter((tw) =>
        queryWords.some((qw) => tw.includes(qw) || qw.includes(tw))
      );
      if (titleMatches.length > 0) {
        const wordMatchScore =
          (titleMatches.length /
            Math.max(titleWords.length, queryWords.length)) *
          0.4;
        score += wordMatchScore;
        console.log(
          `🔤 Word matches (${titleMatches.length}/${Math.max(
            titleWords.length,
            queryWords.length
          )}): "${article.title}" - Score: ${score}`
        );
      }

      // Tag matches
      if (article.tags && article.tags.length > 0) {
        const tagMatches = article.tags.filter((tag) =>
          queryWords.some((qw) => tag.toLowerCase().includes(qw))
        );
        score +=
          (tagMatches.length /
            Math.max(article.tags.length, queryWords.length)) *
          0.2;
      }

      // Summary match
      if (summaryLower.includes(queryLower)) {
        score += 0.15;
      }

      // Content match (lower weight)
      if (contentLower.includes(queryLower)) {
        score += 0.1;
      }

      // Word frequency in content
      const contentWords = contentLower.split(/\s+/);
      const matchingWords = contentWords.filter((cw) =>
        queryWords.some((qw) => cw.includes(qw) || qw.includes(cw))
      );
      score += Math.min(matchingWords.length / (queryWords.length * 10), 0.1);

      // No popularity boost needed

      return {
        ...article,
        relevance_score: Math.min(score, 1.0), // Cap at 1.0
      };
    });

    // Log all articles with scores (for debugging)
    console.log(
      "📋 All articles with relevance scores:",
      articlesWithScores.map((a) => ({
        title: a.title,
        score: Math.round(a.relevance_score * 100) + "%",
        meetsThreshold: a.relevance_score >= minRelevance,
      }))
    );

    // Sort by relevance score and filter by minimum relevance
    const filtered = articlesWithScores
      .filter((article) => article.relevance_score >= minRelevance)
      .sort((a, b) => b.relevance_score - a.relevance_score)
      .slice(0, limit);

    console.log(
      `✅ Filtered to ${filtered.length} articles meeting ${Math.round(
        minRelevance * 100
      )}% threshold`
    );

    // Record search interaction (async, don't wait)
    recordSearchInteraction(
      query,
      filtered.map((a) => a.id)
    ).catch((err) => console.error("Failed to record KB search:", err));

    return {
      articles: filtered,
      total: filtered.length,
      query: query,
    };
  } catch (error) {
    console.error("Knowledge base search error:", error);
    return { articles: [], total: 0, error: error.message };
  }
}

/**
 * Get a single article by ID
 * @param {string} id - Article ID
 * @returns {Promise<Object|null>} Article object or null
 */
export async function getArticleById(id) {
  try {
    const { data, error } = await supabase
      .from(KB_TABLE)
      .select("*")
      .eq("id", id)
      .eq("status", "published")
      .single();

    if (error) {
      console.error("Get KB article error:", error);
      return null;
    }

    return data;
  } catch (error) {
    console.error("Get KB article error:", error);
    return null;
  }
}

/**
 * Get all articles (for admin/managing)
 * @param {object} filters - Filter options
 * @returns {Promise<Array>} Array of articles
 */
export async function getAllArticles(filters = {}) {
  const { status = null, category = null, limit = 100, offset = 0 } = filters;

  try {
    let query = supabase
      .from(KB_TABLE)
      .select("*")
      .order("created_at", { ascending: false })
      .range(offset, offset + limit - 1);

    if (status) {
      query = query.eq("status", status);
    }

    if (category) {
      query = query.eq("category", category);
    }

    const { data, error } = await query;

    if (error) {
      console.error("Get all KB articles error:", error);
      return { articles: [], total: 0 };
    }

    return { articles: data || [], total: data?.length || 0 };
  } catch (error) {
    console.error("Get all KB articles error:", error);
    return { articles: [], total: 0 };
  }
}

/**
 * Create a new article
 * @param {object} articleData - Article data
 * @returns {Promise<Object>} Created article
 */
export async function createArticle(articleData) {
  try {
    const insertData = {
      title: articleData.title.trim(),
      content: articleData.content.trim(),
      summary: articleData.summary?.trim() || null,
      category: articleData.category || "General",
      tags: articleData.tags || [],
      status: articleData.status || "draft",
      created_by: articleData.created_by || null,
    };

    // If metadata exists, we'll store it in a JSONB column (if it exists in your schema)
    // For now, we'll just insert the basic fields
    // You can extend the schema later to add a metadata JSONB column if needed

    const { data, error } = await supabase
      .from(KB_TABLE)
      .insert(insertData)
      .select()
      .single();

    if (error) {
      console.error("Supabase insert error:", error);
      // Provide more detailed error message
      throw new Error(
        `Database error: ${error.message || JSON.stringify(error)}`
      );
    }

    console.log("KB article inserted successfully with ID:", data?.id);
    return data;
  } catch (error) {
    console.error("Create KB article error:", error);
    // Re-throw with better error message
    if (error.message) {
      throw error;
    }
    throw new Error(
      `Failed to create KB article: ${error.message || JSON.stringify(error)}`
    );
  }
}

/**
 * Update an article
 * @param {string} id - Article ID
 * @param {object} updates - Update data
 * @returns {Promise<Object>} Updated article
 */
export async function updateArticle(id, updates) {
  try {
    const updateData = {
      updated_at: new Date().toISOString(),
    };

    if (updates.title !== undefined) updateData.title = updates.title.trim();
    if (updates.content !== undefined)
      updateData.content = updates.content.trim();
    if (updates.summary !== undefined)
      updateData.summary = updates.summary?.trim() || null;
    if (updates.category !== undefined) updateData.category = updates.category;
    if (updates.tags !== undefined) updateData.tags = updates.tags;
    if (updates.status !== undefined) updateData.status = updates.status;

    const { data, error } = await supabase
      .from(KB_TABLE)
      .update(updateData)
      .eq("id", id)
      .select()
      .single();

    if (error) {
      throw error;
    }

    return data;
  } catch (error) {
    console.error("Update KB article error:", error);
    throw error;
  }
}

/**
 * Delete an article
 * @param {string} id - Article ID
 * @returns {Promise<boolean>} Success status
 */
export async function deleteArticle(id) {
  try {
    const { error } = await supabase.from(KB_TABLE).delete().eq("id", id);

    if (error) {
      throw error;
    }

    return true;
  } catch (error) {
    console.error("Delete KB article error:", error);
    throw error;
  }
}

/**
 * Record a search/interaction (view)
 * @param {string} query - User query
 * @param {Array<string>} articleIds - Article IDs that were returned
 * @param {object} metadata - Additional metadata
 */
export async function recordSearchInteraction(
  query,
  articleIds,
  metadata = {}
) {
  try {
    if (!articleIds || articleIds.length === 0) return;

    const interactions = articleIds.map((articleId) => ({
      article_id: articleId,
      user_query: query,
      user_email: metadata.user_email || null,
      session_id: metadata.session_id || null,
      source: metadata.source || "chat",
    }));

    const { error } = await supabase
      .from(KB_INTERACTIONS_TABLE)
      .insert(interactions);

    if (error) {
      console.error("Record KB interaction error:", error);
    }
  } catch (error) {
    console.error("Record KB interaction error:", error);
  }
}

/**
 * Record user feedback on an article
 * @param {string} articleId - Article ID
 * @param {boolean} wasHelpful - Whether article was helpful
 * @param {object} metadata - Additional metadata
 */
export async function recordFeedback(articleId, wasHelpful, metadata = {}) {
  try {
    // Record feedback interaction only
    const { error: feedbackError } = await supabase
      .from(KB_INTERACTIONS_TABLE)
      .update({
        was_helpful: wasHelpful,
        feedback_at: new Date().toISOString(),
        ticket_id: metadata.ticket_id || null,
        led_to_ticket: metadata.ticket_id ? true : false,
      })
      .eq("article_id", articleId)
      .is("was_helpful", null)
      .order("viewed_at", { ascending: false })
      .limit(1);

    if (feedbackError) {
      console.error("Record KB feedback error:", feedbackError);
    }
  } catch (error) {
    console.error("Record KB feedback error:", error);
  }
}

/**
 * Get article statistics
 * @param {string} articleId - Article ID
 * @returns {Promise<Object>} Statistics object
 */
export async function getArticleStats(articleId) {
  try {
    const { data: interactions } = await supabase
      .from(KB_INTERACTIONS_TABLE)
      .select("was_helpful, led_to_ticket")
      .eq("article_id", articleId);

    const helpfulCount =
      interactions?.filter((i) => i.was_helpful === true).length || 0;
    const notHelpfulCount =
      interactions?.filter((i) => i.was_helpful === false).length || 0;
    const totalFeedback = helpfulCount + notHelpfulCount;

    const stats = {
      total_interactions: interactions?.length || 0,
      tickets_created: interactions?.filter((i) => i.led_to_ticket).length || 0,
      helpful_count: helpfulCount,
      not_helpful_count: notHelpfulCount,
    };

    stats.helpfulness_rate =
      totalFeedback > 0 ? ((helpfulCount / totalFeedback) * 100).toFixed(1) : 0;

    return stats;
  } catch (error) {
    console.error("Get KB article stats error:", error);
    return null;
  }
}
