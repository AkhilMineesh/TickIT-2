/**
 * Knowledge Base Embeddings Service
 * 
 * Handles generation and management of embeddings for knowledge base articles
 * Uses OpenAI's text-embedding-3-small model (1536 dimensions)
 */

import { createClient } from '@supabase/supabase-js';
import OpenAI from 'openai';

const KB_TABLE = 'knowledge_base_articles';
const EMBEDDING_MODEL = 'text-embedding-3-small'; // 1536 dimensions, cost-effective

// Lazy initialization of clients to support both Next.js and Node.js scripts
let supabase = null;
let openai = null;

function getSupabaseClient() {
  if (!supabase) {
    if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
      throw new Error('Missing Supabase environment variables');
    }
    supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      process.env.SUPABASE_SERVICE_ROLE_KEY
    );
  }
  return supabase;
}

function getOpenAIClient() {
  if (!openai) {
    if (!process.env.OPENAI_API_KEY) {
      throw new Error('Missing OpenAI API key');
    }
    openai = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY,
    });
  }
  return openai;
}

class KBEmbeddingsService {
  /**
   * Generate embedding for a text using OpenAI
   * @param {string} text - Text to generate embedding for
   * @returns {Promise<Array<number>>} Embedding vector (1536 dimensions)
   */
  async generateEmbedding(text) {
    if (!text || text.trim().length === 0) {
      throw new Error('Text is required for embedding generation');
    }

    try {
      console.log(`🔮 Generating embedding for text (${text.length} chars)...`);
      
      const response = await getOpenAIClient().embeddings.create({
        model: EMBEDDING_MODEL,
        input: text.trim(),
      });

      const embedding = response.data[0].embedding;
      
      if (!embedding || embedding.length !== 1536) {
        throw new Error(`Invalid embedding length: ${embedding?.length || 0}, expected 1536`);
      }

      console.log(`✅ Generated embedding (${embedding.length} dimensions)`);
      return embedding;
    } catch (error) {
      console.error('❌ Error generating embedding:', error);
      throw error;
    }
  }

  /**
   * Generate embedding for a user query
   * @param {string} query - User search query
   * @returns {Promise<Array<number>>} Query embedding vector
   */
  async generateQueryEmbedding(query) {
    return await this.generateEmbedding(query);
  }

  /**
   * Search articles using vector similarity
   * Uses cosine similarity to find most relevant articles
   * @param {string} query - User search query
   * @param {Object} options - Search options
   * @returns {Promise<Array>} Array of articles with similarity scores
   */
  async vectorSearch(query, options = {}) {
    const { 
      limit = 5, 
      category = null, 
      minSimilarity = 0.5, // Cosine similarity threshold (0-1) - lowered to 0.5 for better matching
    } = options;

    if (!query || query.trim().length === 0) {
      return { articles: [], total: 0 };
    }

    try {
      // Generate embedding for the query
      console.log(`🔮 [VECTOR SEARCH] Generating query embedding for: "${query.substring(0, 50)}..."`);
      const queryEmbedding = await this.generateQueryEmbedding(query);
      console.log(`🔮 [VECTOR SEARCH] Query embedding generated, length: ${queryEmbedding.length}`);

      // Build the vector search query using RPC function
      // The RPC function returns similarity scores (0-1, higher is better)
      const { data: articles, error } = await getSupabaseClient().rpc('match_kb_articles', {
        query_embedding: queryEmbedding,
        match_threshold: minSimilarity, // Minimum similarity threshold (0-1)
        match_count: limit * 2, // Get more results for filtering
        category_filter: category || null,
      });

      if (error) {
        // Check if error is due to missing RPC function or missing embeddings
        console.warn('⚠️ Vector search RPC error:', error.message);
        
        // If RPC function doesn't exist, try manual vector search
        if (error.message?.includes('function') || error.message?.includes('does not exist')) {
          console.warn('⚠️ RPC function not found, using manual vector search...');
          return await this.manualVectorSearch(queryEmbedding, query, { limit, category, minSimilarity });
        }
        
        // For other errors (like missing embeddings), return empty and let text search handle it
        console.warn('⚠️ Vector search failed, will fall back to text search');
        return { articles: [], total: 0, error: error.message };
      }

      // Articles already have similarity scores from RPC function (0-1, higher is better)
      const articlesWithScores = (articles || []).map(article => ({
        id: article.id,
        title: article.title,
        summary: article.summary,
        content: article.content,
        category: article.category,
        tags: article.tags,
        relevance_score: article.similarity || 0, // RPC function returns similarity directly
      }));

      // Filter by minimum similarity and sort
      const filtered = articlesWithScores
        .filter(article => article.relevance_score >= minSimilarity)
        .sort((a, b) => b.relevance_score - a.relevance_score)
        .slice(0, limit);

      console.log(`✅ Vector search found ${filtered.length} articles (min similarity: ${minSimilarity})`);

      return {
        articles: filtered,
        total: filtered.length,
        query: query,
        search_method: 'vector',
      };
    } catch (error) {
      console.error('❌ Vector search error:', error);
      // Return empty results on error - will fall back to text search
      return { articles: [], total: 0, error: error.message };
    }
  }

  /**
   * Manual vector search (fallback if RPC function doesn't exist)
   * Fetches articles and calculates cosine similarity in JavaScript
   */
  async manualVectorSearch(queryEmbedding, query, options = {}) {
    const { limit = 5, category = null, minSimilarity = 0.7 } = options;

    try {
      // Fetch all published articles with embeddings
      let dbQuery = getSupabaseClient()
        .from(KB_TABLE)
        .select('id, title, summary, content, category, tags, embedding')
        .eq('status', 'published')
        .not('embedding', 'is', null);

      if (category) {
        dbQuery = dbQuery.eq('category', category);
      }

      const { data: articles, error } = await dbQuery;

      if (error || !articles || articles.length === 0) {
        console.warn('⚠️ No articles with embeddings found');
        return { articles: [], total: 0 };
      }

      // Calculate cosine similarity for each article
      const articlesWithScores = articles.map(article => {
        if (!article.embedding || article.embedding.length !== queryEmbedding.length) {
          return null; // Skip articles with invalid embeddings
        }

        const similarity = this.cosineSimilarity(queryEmbedding, article.embedding);
        
        return {
          id: article.id,
          title: article.title,
          summary: article.summary,
          content: article.content,
          category: article.category,
          tags: article.tags,
          relevance_score: similarity,
        };
      }).filter(article => article !== null && article.relevance_score >= minSimilarity);

      // Sort by similarity and limit
      const filtered = articlesWithScores
        .sort((a, b) => b.relevance_score - a.relevance_score)
        .slice(0, limit);

      console.log(`✅ Manual vector search found ${filtered.length} articles`);

      return {
        articles: filtered,
        total: filtered.length,
        query: query,
        search_method: 'vector_manual',
      };
    } catch (error) {
      console.error('❌ Manual vector search error:', error);
      return { articles: [], total: 0, error: error.message };
    }
  }

  /**
   * Calculate cosine similarity between two vectors
   * @param {Array<number>} vecA - First vector
   * @param {Array<number>} vecB - Second vector
   * @returns {number} Cosine similarity (0-1)
   */
  cosineSimilarity(vecA, vecB) {
    if (vecA.length !== vecB.length) {
      throw new Error('Vectors must have the same length');
    }

    let dotProduct = 0;
    let normA = 0;
    let normB = 0;

    for (let i = 0; i < vecA.length; i++) {
      dotProduct += vecA[i] * vecB[i];
      normA += vecA[i] * vecA[i];
      normB += vecB[i] * vecB[i];
    }

    const magnitude = Math.sqrt(normA) * Math.sqrt(normB);
    if (magnitude === 0) return 0;

    return dotProduct / magnitude;
  }
}

// Export singleton instance
export const kbEmbeddings = new KBEmbeddingsService();

