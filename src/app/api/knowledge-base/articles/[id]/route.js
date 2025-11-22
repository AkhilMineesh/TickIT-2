import { NextResponse } from 'next/server';
import { 
  getArticleById, 
  updateArticle, 
  deleteArticle,
  getArticleStats 
} from '@/services/knowledge-base.service';

/**
 * GET /api/knowledge-base/articles/[id]
 * Get a single article by ID
 */
export async function GET(request, { params }) {
  try {
    const { id } = await params;

    if (!id) {
      return NextResponse.json(
        { error: 'Article ID is required' },
        { status: 400 }
      );
    }

    const article = await getArticleById(id);

    if (!article) {
      return NextResponse.json(
        { error: 'Article not found' },
        { status: 404 }
      );
    }

    // Get statistics
    const stats = await getArticleStats(id);

    return NextResponse.json({
      success: true,
      article,
      stats,
    });
  } catch (error) {
    console.error('KB article GET error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch article', details: error.message },
      { status: 500 }
    );
  }
}

/**
 * PUT /api/knowledge-base/articles/[id]
 * Update an article
 */
export async function PUT(request, { params }) {
  try {
    const { id } = await params;
    const body = await request.json();

    if (!id) {
      return NextResponse.json(
        { error: 'Article ID is required' },
        { status: 400 }
      );
    }

    const article = await updateArticle(id, body);

    return NextResponse.json({
      success: true,
      article,
      message: 'Article updated successfully',
    });
  } catch (error) {
    console.error('KB article PUT error:', error);
    return NextResponse.json(
      { error: 'Failed to update article', details: error.message },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/knowledge-base/articles/[id]
 * Delete an article
 */
export async function DELETE(request, { params }) {
  try {
    const { id } = await params;

    if (!id) {
      return NextResponse.json(
        { error: 'Article ID is required' },
        { status: 400 }
      );
    }

    await deleteArticle(id);

    return NextResponse.json({
      success: true,
      message: 'Article deleted successfully',
    });
  } catch (error) {
    console.error('KB article DELETE error:', error);
    return NextResponse.json(
      { error: 'Failed to delete article', details: error.message },
      { status: 500 }
    );
  }
}

