import { createClient } from '@supabase/supabase-js';
import { kbEmbeddings } from './kb-embeddings.service.js';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
);

const KB_TABLE = 'knowledge_articles';
const KB_INTERACTIONS_TABLE = 'knowledge_base_interactions';

/**
 * Search knowledge base articles using vector similarity search
 * Falls back to text search if vector search is unavailable
 * @param {string} query - Search query
 * @param {object} options - Search options
 * @returns {Promise<Array>} Array of matching articles with relevance scores
 */
export async function searchArticles(query, options = {}) {
  const {
    limit = 5,
    category = null,
    minRelevance = 0.3,
    useVectorSearch = true,
  } = options;

  if (!query || query.trim().length === 0) {
    return { articles: [], total: 0 };
  }

  try {
    // Try vector search first if enabled
    if (useVectorSearch) {
      try {
        console.log('🔮 [VECTOR SEARCH] Attempting vector search for query:', query.substring(0, 50));
        console.log('🔮 [VECTOR SEARCH] Options:', { limit, category, minRelevance, useVectorSearch });
        // Convert minRelevance (0-1) to minSimilarity for vector search
        // Vector search uses similarity scores (0-1), so we can use minRelevance directly
        const vectorResults = await kbEmbeddings.vectorSearch(query, {
          limit,
          category,
          minSimilarity: minRelevance, // Use minRelevance as similarity threshold
        });

        console.log('🔮 Vector search result:', {
          articlesFound: vectorResults.articles?.length || 0,
          searchMethod: vectorResults.search_method,
          error: vectorResults.error,
        });

        if (vectorResults.articles && vectorResults.articles.length > 0) {
          console.log(`✅ Vector search found ${vectorResults.articles.length} articles`);
          return vectorResults;
        } else {
          // Only fall back to text search if vector search truly failed (error or threshold issue)
          // If it's just a threshold issue, the caller will retry with lower threshold
          if (vectorResults.error) {
            console.warn('⚠️ Vector search error:', vectorResults.error);
            console.log('⚠️ Vector search failed, falling back to text search...');
          } else {
            // No error, just no results at this threshold - let caller retry with lower threshold
            console.log(`⚠️ Vector search found 0 articles at ${minRelevance * 100}% threshold (this is expected if threshold is too high)`);
          }
        }
      } catch (vectorError) {
        console.error('❌ Vector search exception:', vectorError);
        console.warn('⚠️ Vector search failed, falling back to text search:', vectorError.message);
        // Continue to text search fallback
      }
    }

    // Fallback to text-based search (original implementation)
    console.log('📝 Using text-based search (fallback)...');
    const searchTerms = query.trim().toLowerCase();
    
    // Split query into terms for better matching
    const searchWords = searchTerms.split(/\s+/).filter(w => w.length > 2);
    const tsquery = searchWords.map(word => `${word}:*`).join(' & ');
    
    // Start with base query - only published articles
    let dbQuery = supabase
      .from(KB_TABLE)
      .select('id, title, summary, content, category, tags, created_at')
      .eq('status', 'published')
      .order('created_at', { ascending: false });

    // Apply category filter if provided
    if (category) {
      dbQuery = dbQuery.eq('category', category);
    }

    // Execute query
    const { data, error } = await dbQuery.limit(limit * 2); // Get more for relevance filtering

    if (error) {
      console.error('KB search error:', error);
      return { articles: [], total: 0 };
    }

    if (!data || data.length === 0) {
      return { articles: [], total: 0 };
    }

    // Calculate relevance scores
    const articlesWithScores = data.map(article => {
      let score = 0;
      const queryLower = query.toLowerCase();
      const titleLower = (article.title || '').toLowerCase();
      const contentLower = (article.content || '').toLowerCase();
      const summaryLower = (article.summary || '').toLowerCase();
      const tagsLower = (article.tags || []).map(t => t.toLowerCase()).join(' ');

      // Title match (highest weight)
      if (titleLower.includes(queryLower)) {
        score += 0.5;
      }
      // Exact title match
      if (titleLower === queryLower) {
        score += 0.3;
      }
      // Title word matches
      const titleWords = titleLower.split(/\s+/);
      const queryWords = queryLower.split(/\s+/);
      const titleMatches = titleWords.filter(tw => queryWords.some(qw => tw.includes(qw) || qw.includes(tw)));
      score += (titleMatches.length / Math.max(titleWords.length, queryWords.length)) * 0.3;

      // Tag matches
      if (article.tags && article.tags.length > 0) {
        const tagMatches = article.tags.filter(tag => 
          queryWords.some(qw => tag.toLowerCase().includes(qw))
        );
        score += (tagMatches.length / Math.max(article.tags.length, queryWords.length)) * 0.2;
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
      const matchingWords = contentWords.filter(cw => 
        queryWords.some(qw => cw.includes(qw) || qw.includes(cw))
      );
      score += Math.min(matchingWords.length / (queryWords.length * 10), 0.1);

      // No popularity boost needed

      return {
        ...article,
        relevance_score: Math.min(score, 1.0), // Cap at 1.0
      };
    });

    // Sort by relevance score and filter by minimum relevance
    const filtered = articlesWithScores
      .filter(article => article.relevance_score >= minRelevance)
      .sort((a, b) => b.relevance_score - a.relevance_score)
      .slice(0, limit);

    // Record search interaction (async, don't wait)
    recordSearchInteraction(query, filtered.map(a => a.id)).catch(err => 
      console.error('Failed to record KB search:', err)
    );

    return {
      articles: filtered,
      total: filtered.length,
      query: query,
    };
  } catch (error) {
    console.error('Knowledge base search error:', error);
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
      .select('*')
      .eq('id', id)
      .eq('status', 'published')
      .single();

    if (error) {
      console.error('Get KB article error:', error);
      return null;
    }

    return data;
  } catch (error) {
    console.error('Get KB article error:', error);
    return null;
  }
}

/**
 * Get all articles (for admin/managing)
 * @param {object} filters - Filter options
 * @returns {Promise<Array>} Array of articles
 */
export async function getAllArticles(filters = {}) {
  const {
    status = null,
    category = null,
    limit = 100,
    offset = 0,
  } = filters;

  try {
    let query = supabase
      .from(KB_TABLE)
      .select('*')
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1);

    if (status) {
      query = query.eq('status', status);
    }

    if (category) {
      query = query.eq('category', category);
    }

    const { data, error } = await query;

    if (error) {
      console.error('Get all KB articles error:', error);
      return { articles: [], total: 0 };
    }

    return { articles: data || [], total: data?.length || 0 };
  } catch (error) {
    console.error('Get all KB articles error:', error);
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
      category: articleData.category || 'General',
      tags: articleData.tags || [],
      status: articleData.status || 'draft',
      created_by: articleData.created_by || null,
      // New schema fields
      problem_summary: articleData.problem_summary?.trim() || null,
      symptoms: articleData.symptoms || null,
      error_messages: articleData.error_messages?.trim() || null,
      affected_systems: articleData.affected_systems || null,
      os_versions: articleData.os_versions || null,
      software_versions: articleData.software_versions || null,
      network_environment: articleData.network_environment?.trim() || null,
      user_role: articleData.user_role?.trim() || null,
      device_info: articleData.device_info?.trim() || null,
      troubleshooting: articleData.troubleshooting || null,
      root_cause: articleData.root_cause?.trim() || null,
      contributing_factors: articleData.contributing_factors?.trim() || null,
      resolution_steps: articleData.resolution_steps || null,
      verification_steps: articleData.verification_steps || null,
      conversation_user_issue: articleData.conversation_user_issue?.trim() || null,
      conversation_support_summary: articleData.conversation_support_summary?.trim() || null,
      conversation_resolution_path: articleData.conversation_resolution_path?.trim() || null,
      user_confirmation: articleData.user_confirmation?.trim() || null,
      prevention: articleData.prevention?.trim() || null,
      best_practices: articleData.best_practices?.trim() || null,
      related_articles: articleData.related_articles || null,
      related_tickets: articleData.related_tickets || null,
      external_resources: articleData.external_resources || null,
      priority: articleData.priority || null,
      complexity: articleData.complexity || null,
      target_audience: articleData.target_audience?.trim() || null,
    };

    const { data, error } = await supabase
      .from(KB_TABLE)
      .insert(insertData)
      .select()
      .single();

    if (error) {
      throw error;
    }

    // Generate embeddings for the article (async, don't block response)
    // Combine all relevant fields for better semantic search
    const embeddingText = [
      articleData.title.trim(),
      articleData.summary?.trim() || '',
      articleData.problem_summary?.trim() || '',
      articleData.content.trim(),
      articleData.root_cause?.trim() || '',
      articleData.resolution_steps?.join(' ') || '',
      articleData.symptoms?.join(' ') || '',
      articleData.conversation_user_issue?.trim() || '',
      articleData.conversation_support_summary?.trim() || '',
    ]
      .filter(text => text.length > 0)
      .join('\n\n');

    if (embeddingText.length > 0) {
      console.log(`🔮 Generating embeddings for new KB article: ${data.id}`);
      generateAndStoreEmbedding(data.id, embeddingText).catch(err => {
        console.error(`❌ Failed to generate embeddings for article ${data.id}:`, err);
        // Don't throw - article creation succeeded, embeddings can be generated later
      });
    }

    return data;
  } catch (error) {
    console.error('Create KB article error:', error);
    throw error;
  }
}

/**
 * Generate and store embedding for an article
 * @param {string} articleId - Article ID
 * @param {string} text - Text to generate embedding for
 * @returns {Promise<void>}
 */
async function generateAndStoreEmbedding(articleId, text) {
  try {
    if (!text || text.trim().length === 0) {
      console.warn(`⚠️ Skipping embedding generation for article ${articleId}: empty text`);
      return;
    }

    console.log(`🔮 Generating embedding for article ${articleId} (${text.length} chars)...`);
    const embedding = await kbEmbeddings.generateEmbedding(text);
    
    console.log(`💾 Storing embedding for article ${articleId}...`);
    const { error: updateError } = await supabase
      .from(KB_TABLE)
      .update({ embedding })
      .eq('id', articleId);

    if (updateError) {
      throw updateError;
    }

    console.log(`✅ Successfully generated and stored embedding for article ${articleId}`);
  } catch (error) {
    console.error(`❌ Error generating/storing embedding for article ${articleId}:`, error);
    throw error;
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

    // Track if content-related fields changed (need to regenerate embeddings)
    const contentChanged = 
      updates.title !== undefined ||
      updates.content !== undefined ||
      updates.summary !== undefined ||
      updates.problem_summary !== undefined ||
      updates.root_cause !== undefined ||
      updates.resolution_steps !== undefined ||
      updates.symptoms !== undefined ||
      updates.conversation_user_issue !== undefined ||
      updates.conversation_support_summary !== undefined;

    // Core fields
    if (updates.title !== undefined) updateData.title = updates.title.trim();
    if (updates.content !== undefined) updateData.content = updates.content.trim();
    if (updates.summary !== undefined) updateData.summary = updates.summary?.trim() || null;
    if (updates.category !== undefined) updateData.category = updates.category;
    if (updates.tags !== undefined) updateData.tags = updates.tags;
    if (updates.status !== undefined) updateData.status = updates.status;

    // New schema fields
    if (updates.problem_summary !== undefined) updateData.problem_summary = updates.problem_summary?.trim() || null;
    if (updates.symptoms !== undefined) updateData.symptoms = updates.symptoms;
    if (updates.error_messages !== undefined) updateData.error_messages = updates.error_messages?.trim() || null;
    if (updates.affected_systems !== undefined) updateData.affected_systems = updates.affected_systems;
    if (updates.os_versions !== undefined) updateData.os_versions = updates.os_versions;
    if (updates.software_versions !== undefined) updateData.software_versions = updates.software_versions;
    if (updates.network_environment !== undefined) updateData.network_environment = updates.network_environment?.trim() || null;
    if (updates.user_role !== undefined) updateData.user_role = updates.user_role?.trim() || null;
    if (updates.device_info !== undefined) updateData.device_info = updates.device_info?.trim() || null;
    if (updates.troubleshooting !== undefined) updateData.troubleshooting = updates.troubleshooting;
    if (updates.root_cause !== undefined) updateData.root_cause = updates.root_cause?.trim() || null;
    if (updates.contributing_factors !== undefined) updateData.contributing_factors = updates.contributing_factors?.trim() || null;
    if (updates.resolution_steps !== undefined) updateData.resolution_steps = updates.resolution_steps;
    if (updates.verification_steps !== undefined) updateData.verification_steps = updates.verification_steps;
    if (updates.conversation_user_issue !== undefined) updateData.conversation_user_issue = updates.conversation_user_issue?.trim() || null;
    if (updates.conversation_support_summary !== undefined) updateData.conversation_support_summary = updates.conversation_support_summary?.trim() || null;
    if (updates.conversation_resolution_path !== undefined) updateData.conversation_resolution_path = updates.conversation_resolution_path?.trim() || null;
    if (updates.user_confirmation !== undefined) updateData.user_confirmation = updates.user_confirmation?.trim() || null;
    if (updates.prevention !== undefined) updateData.prevention = updates.prevention?.trim() || null;
    if (updates.best_practices !== undefined) updateData.best_practices = updates.best_practices?.trim() || null;
    if (updates.related_articles !== undefined) updateData.related_articles = updates.related_articles;
    if (updates.related_tickets !== undefined) updateData.related_tickets = updates.related_tickets;
    if (updates.external_resources !== undefined) updateData.external_resources = updates.external_resources;
    if (updates.priority !== undefined) updateData.priority = updates.priority;
    if (updates.complexity !== undefined) updateData.complexity = updates.complexity;
    if (updates.target_audience !== undefined) updateData.target_audience = updates.target_audience?.trim() || null;
    if (updates.view_count !== undefined) updateData.view_count = updates.view_count;

    const { data, error } = await supabase
      .from(KB_TABLE)
      .update(updateData)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      throw error;
    }

    // Regenerate embeddings if content-related fields changed
    if (contentChanged && data) {
      const embeddingText = [
        data.title || '',
        data.summary || '',
        data.content || '',
      ]
        .filter(text => text.length > 0)
        .join('\n\n');

      if (embeddingText.length > 0) {
        console.log(`🔮 Regenerating embeddings for updated KB article: ${id}`);
        generateAndStoreEmbedding(id, embeddingText).catch(err => {
          console.error(`❌ Failed to regenerate embeddings for article ${id}:`, err);
          // Don't throw - article update succeeded, embeddings can be regenerated later
        });
      }
    }

    return data;
  } catch (error) {
    console.error('Update KB article error:', error);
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
    const { error } = await supabase
      .from(KB_TABLE)
      .delete()
      .eq('id', id);

    if (error) {
      throw error;
    }

    return true;
  } catch (error) {
    console.error('Delete KB article error:', error);
    throw error;
  }
}

/**
 * Record a search/interaction (view)
 * @param {string} query - User query
 * @param {Array<string>} articleIds - Article IDs that were returned
 * @param {object} metadata - Additional metadata
 */
export async function recordSearchInteraction(query, articleIds, metadata = {}) {
  try {
    if (!articleIds || articleIds.length === 0) return;

    const interactions = articleIds.map(articleId => ({
      article_id: articleId,
      user_query: query,
      user_email: metadata.user_email || null,
      session_id: metadata.session_id || null,
      source: metadata.source || 'chat',
    }));

    const { error } = await supabase
      .from(KB_INTERACTIONS_TABLE)
      .insert(interactions);

    if (error) {
      console.error('Record KB interaction error:', error);
    }
  } catch (error) {
    console.error('Record KB interaction error:', error);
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
      .eq('article_id', articleId)
      .is('was_helpful', null)
      .order('viewed_at', { ascending: false })
      .limit(1);

    if (feedbackError) {
      console.error('Record KB feedback error:', feedbackError);
    }
  } catch (error) {
    console.error('Record KB feedback error:', error);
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
      .select('was_helpful, led_to_ticket')
      .eq('article_id', articleId);

    const helpfulCount = interactions?.filter(i => i.was_helpful === true).length || 0;
    const notHelpfulCount = interactions?.filter(i => i.was_helpful === false).length || 0;
    const totalFeedback = helpfulCount + notHelpfulCount;

    const stats = {
      total_interactions: interactions?.length || 0,
      tickets_created: interactions?.filter(i => i.led_to_ticket).length || 0,
      helpful_count: helpfulCount,
      not_helpful_count: notHelpfulCount,
    };

    stats.helpfulness_rate = totalFeedback > 0 
      ? ((helpfulCount / totalFeedback) * 100).toFixed(1) 
      : 0;

    return stats;
  } catch (error) {
    console.error('Get KB article stats error:', error);
    return null;
  }
}

