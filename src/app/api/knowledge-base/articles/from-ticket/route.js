import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { convertTicketToKBArticle } from '@/services/ticket-to-kb.service';
import { createArticle } from '@/services/knowledge-base.service';

// Server-side Supabase client
const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
);

const SOLMAN_TABLE = 'solman_tickets';
const GLPI_TABLE = 'ticket_details';
const KB_TABLE = 'knowledge_base_articles';

/**
 * Helper function to fetch ticket from either Solman or GLPI table
 */
async function fetchTicketFromAnySource(ticketId, source) {
  // If source is specified, fetch from that table
  if (source === 'solman_tickets' || source === 'Solman') {
    const { data, error } = await supabase
      .from(SOLMAN_TABLE)
      .select('*')
      .eq('id', ticketId)
      .single();
    return { data, error, source: 'solman_tickets' };
  } else if (source === 'ticket_details' || source === 'GLPI' || source === 'Email' || source === 'Chat' || source === 'Helpdesk') {
    const { data, error } = await supabase
      .from(GLPI_TABLE)
      .select('*')
      .eq('id', ticketId)
      .single();
    return { data, error, source: 'ticket_details' };
  }

  // If source not specified, try both tables
  // First try Solman
  let { data, error } = await supabase
    .from(SOLMAN_TABLE)
    .select('*')
    .eq('id', ticketId)
    .single();

  if (!error && data) {
    return { data, error: null, source: 'solman_tickets' };
  }

  // If not found in Solman, try GLPI
  ({ data, error } = await supabase
    .from(GLPI_TABLE)
    .select('*')
    .eq('id', ticketId)
    .single());

  if (!error && data) {
    return { data, error: null, source: 'ticket_details' };
  }

  return { data: null, error, source: null };
}

/**
 * GET /api/knowledge-base/articles/from-ticket?ticketId=xxx&source=xxx
 * Generate a KB article preview from a ticket (for editing before creation)
 */
export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const ticketId = searchParams.get('ticketId');
    const source = searchParams.get('source'); // Optional: 'solman_tickets' or 'ticket_details'

    if (!ticketId) {
      return NextResponse.json(
        { error: 'Ticket ID is required' },
        { status: 400 }
      );
    }

    // Fetch ticket from appropriate source
    const { data: ticket, error: ticketError, source: ticketSource } = await fetchTicketFromAnySource(ticketId, source);

    if (ticketError || !ticket) {
      return NextResponse.json(
        { error: 'Ticket not found' },
        { status: 404 }
      );
    }

    // Check if ticket is resolved
    // Handle both Solman and GLPI ticket status formats
    const status = (ticket.status || ticket.status_label || '').toLowerCase();
    const isResolved = status.includes('solved') || status.includes('resolved') || status.includes('closed');

    if (!isResolved) {
      return NextResponse.json(
        { error: 'Ticket must be resolved before creating a KB article' },
        { status: 400 }
      );
    }

    // Check if KB article already exists for this ticket
    const { data: existingArticle } = await supabase
      .from(KB_TABLE)
      .select('id, title')
      .contains('tags', ['ticket-resolution'])
      .ilike('title', `%#${ticketId}%`)
      .single();

    // Convert ticket to KB article format (pass source to help with conversion)
    const articleData = convertTicketToKBArticle(ticket, ticketSource);

    return NextResponse.json({
      success: true,
      article: articleData,
      ticket: {
        id: ticket.id,
        title: ticket.title,
        status: ticket.status,
      },
      existingArticle: existingArticle || null,
    });
  } catch (error) {
    console.error('Error generating KB article from ticket:', error);
    return NextResponse.json(
      { error: 'Internal server error', details: error.message },
      { status: 500 }
    );
  }
}

/**
 * POST /api/knowledge-base/articles/from-ticket
 * Create a KB article from a ticket
 * Body: { ticketId, articleData (optional - for edits), source (optional - 'solman_tickets' or 'ticket_details') }
 */
export async function POST(request) {
  try {
    const body = await request.json();
    const { ticketId, articleData, userId, source } = body;

    if (!ticketId) {
      return NextResponse.json(
        { error: 'Ticket ID is required' },
        { status: 400 }
      );
    }

    // Fetch ticket from appropriate source
    const { data: ticket, error: ticketError, source: ticketSource } = await fetchTicketFromAnySource(ticketId, source);

    if (ticketError || !ticket) {
      return NextResponse.json(
        { error: 'Ticket not found' },
        { status: 404 }
      );
    }

    // Check if ticket is resolved
    // Handle both Solman and GLPI ticket status formats
    const status = (ticket.status || ticket.status_label || '').toLowerCase();
    const isResolved = status.includes('solved') || status.includes('resolved') || status.includes('closed');

    if (!isResolved) {
      return NextResponse.json(
        { error: 'Ticket must be resolved before creating a KB article' },
        { status: 400 }
      );
    }

    // Convert ticket to KB article (use provided articleData if available, pass source)
    // Use the source from request body, or determine from ticketSource
    const sourceToUse = source || ticketSource || (ticketSource === 'solman_tickets' ? 'solman_tickets' : 'ticket_details');
    console.log('Creating KB article - source:', sourceToUse, 'ticketSource:', ticketSource, 'source param:', source);
    
    const baseArticle = convertTicketToKBArticle(ticket, sourceToUse, {
      includeResolutionSteps: true,
    });
    
    const finalArticleData = articleData ? {
      ...baseArticle,
      ...articleData,
      // Ensure important fields are preserved from articleData
      title: articleData.title || baseArticle.title,
      content: articleData.content || baseArticle.content,
      summary: articleData.summary || baseArticle.summary,
      category: articleData.category || baseArticle.category,
      tags: articleData.tags || baseArticle.tags,
      // Ensure metadata is preserved
      metadata: {
        ...baseArticle.metadata,
        ...(articleData.metadata || {}),
      }
    } : baseArticle;

    // Add created_by if provided
    if (userId) {
      finalArticleData.created_by = userId;
    }

    // Ensure status is set (default to 'published' for articles created from resolved tickets)
    if (!finalArticleData.status) {
      finalArticleData.status = 'published';
    }

    console.log('Final article data before creation:', {
      title: finalArticleData.title,
      hasContent: !!finalArticleData.content,
      category: finalArticleData.category,
      status: finalArticleData.status,
    });

    // Create the KB article
    const article = await createArticle(finalArticleData);
    
    console.log('KB article created successfully:', article.id);

    return NextResponse.json({
      success: true,
      article: article,
      message: 'Knowledge Base article created successfully',
    }, { status: 201 });
  } catch (error) {
    console.error('Error creating KB article from ticket:', error);
    return NextResponse.json(
      { error: 'Failed to create KB article', details: error.message },
      { status: 500 }
    );
  }
}

