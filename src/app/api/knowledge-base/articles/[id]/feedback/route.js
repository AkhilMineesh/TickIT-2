import { NextResponse } from 'next/server';
import { recordFeedback } from '@/services/knowledge-base.service';

/**
 * POST /api/knowledge-base/articles/[id]/feedback
 * Record user feedback on an article
 */
export async function POST(request, { params }) {
  try {
    const { id } = await params;
    const body = await request.json();
    const { was_helpful, ticket_id, user_email, session_id } = body;

    if (!id) {
      return NextResponse.json(
        { error: 'Article ID is required' },
        { status: 400 }
      );
    }

    if (typeof was_helpful !== 'boolean') {
      return NextResponse.json(
        { error: 'was_helpful must be a boolean' },
        { status: 400 }
      );
    }

    await recordFeedback(id, was_helpful, {
      ticket_id: ticket_id || null,
      user_email: user_email || null,
      session_id: session_id || null,
    });

    return NextResponse.json({
      success: true,
      message: 'Feedback recorded successfully',
    });
  } catch (error) {
    console.error('KB feedback POST error:', error);
    return NextResponse.json(
      { error: 'Failed to record feedback', details: error.message },
      { status: 500 }
    );
  }
}

