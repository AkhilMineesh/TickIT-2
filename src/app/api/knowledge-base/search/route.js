import { NextResponse } from 'next/server';
import { searchArticles } from '@/services/knowledge-base.service';

/**
 * POST /api/knowledge-base/search
 * Search knowledge base articles
 */
export async function POST(request) {
  try {
    const body = await request.json();
    const { query, limit = 5, category = null, minRelevance = 0.3 } = body;

    if (!query || typeof query !== 'string' || query.trim().length === 0) {
      return NextResponse.json(
        { error: 'Search query is required' },
        { status: 400 }
      );
    }

    const result = await searchArticles(query.trim(), {
      limit: parseInt(limit) || 5,
      category: category || null,
      minRelevance: parseFloat(minRelevance) || 0.3,
    });

    return NextResponse.json({
      success: true,
      ...result,
    });
  } catch (error) {
    console.error('KB search API error:', error);
    return NextResponse.json(
      { 
        error: 'Failed to search knowledge base', 
        details: error.message 
      },
      { status: 500 }
    );
  }
}

