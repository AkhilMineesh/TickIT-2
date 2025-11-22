import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

// Server-side Supabase client
const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
);

const SOLMAN_TABLE = 'solman_tickets';

// GET /api/solman/tickets/[id] - Fetch ticket details by ID
export async function GET(request, { params }) {
  try {
    const { id } = await params;

    if (!id) {
      return NextResponse.json(
        { error: 'Ticket ID is required' },
        { status: 400 }
      );
    }

    const { data, error } = await supabase
      .from(SOLMAN_TABLE)
      .select('*')
      .eq('id', id)
      .single();

    if (error) {
      if (error.code === 'PGRST116') {
        return NextResponse.json(
          { error: 'Ticket not found' },
          { status: 404 }
        );
      }
      console.error('Error fetching Solman ticket:', error);
      return NextResponse.json(
        { error: 'Failed to fetch ticket', details: error.message },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      ticket: data
    });
  } catch (error) {
    console.error('Solman ticket GET error:', error);
    return NextResponse.json(
      { error: 'Internal server error', details: error.message },
      { status: 500 }
    );
  }
}

// PUT /api/solman/tickets/[id] - Update ticket
export async function PUT(request, { params }) {
  try {
    const { id } = await params;
    const body = await request.json();

    if (!id) {
      return NextResponse.json(
        { error: 'Ticket ID is required' },
        { status: 400 }
      );
    }

    // Build update object (only include provided fields)
    // Always update the updated_at timestamp dynamically
    const currentTimestamp = new Date().toISOString();
    const updateData = {
      updated_at: currentTimestamp
    };

    // Allowed fields to update
    const allowedFields = [
      'title',
      'description',
      'status',
      'priority',
      'incident_type',
      'assigned_to',
      'category',
      'system_id',
      'component',
      'resolution',
      'resolution_notes',
      'comments'
    ];

    allowedFields.forEach(field => {
      if (body[field] !== undefined) {
        updateData[field] = typeof body[field] === 'string' 
          ? body[field].trim() 
          : body[field];
      }
    });

    // If no valid fields to update
    if (Object.keys(updateData).length === 1) {
      return NextResponse.json(
        { error: 'No valid fields to update' },
        { status: 400 }
      );
    }

    // Check if user is trying to resolve ticket (status change to Solved/Closed)
    const isResolving = updateData.status && 
      (updateData.status.toLowerCase().includes('solved') || 
       updateData.status.toLowerCase().includes('resolved') || 
       updateData.status.toLowerCase().includes('closed'));

    // If resolving, verify user is a support team member
    if (isResolving) {
      const userId = body.user_id;
      const userEmail = body.user_email;
      const teamId = body.team_id;

      // User must be provided for resolution
      if (!userId && !userEmail) {
        return NextResponse.json(
          { error: 'User information is required to resolve tickets' },
          { status: 400 }
        );
      }

      // Verify user is a support team member (admin with team_id)
      if (userId || userEmail) {
        const userQuery = userId 
          ? supabase.from('users').select('role, team_id, user_id').eq('user_id', userId).single()
          : supabase.from('users').select('role, team_id, user_id').eq('email', userEmail).single();

        const { data: user, error: userError } = await userQuery;

        if (userError || !user) {
          return NextResponse.json(
            { error: 'User not found' },
            { status: 404 }
          );
        }

        // Get user's effective team ID (from team_id field or user_id prefix)
        let effectiveUserTeamId = user.team_id;
        if (user.user_id) {
          const userIdLower = user.user_id.toLowerCase();
          if (userIdLower.includes('_network')) effectiveUserTeamId = 1;
          else if (userIdLower.includes('_software')) effectiveUserTeamId = 2;
          else if (userIdLower.includes('_hardware')) effectiveUserTeamId = 3;
        }

        // Support team members are admins with team_id OR support employees with team_id
        const isSupportTeamMember = 
          (user.role === 'admin' && effectiveUserTeamId) ||
          (user.role === 'support employee' && effectiveUserTeamId);

        if (!isSupportTeamMember) {
          return NextResponse.json(
            { error: 'Only support team members can resolve tickets' },
            { status: 403 }
          );
        }

        // Verify ticket belongs to user's team
        // Get ticket to check team assignment
        const { data: ticketData } = await supabase
          .from(SOLMAN_TABLE)
          .select('group_assigned_id, category, itilcategories_id')
          .eq('id', id)
          .single();

        if (ticketData && effectiveUserTeamId) {
          const ticketTeamId = ticketData.group_assigned_id;

          // Check if ticket team matches user team
          if (ticketTeamId && ticketTeamId !== effectiveUserTeamId) {
            return NextResponse.json(
              { error: 'You can only resolve tickets assigned to your team' },
              { status: 403 }
            );
          }

          // If no team assignment, check by category
          if (!ticketTeamId && ticketData.category) {
            const categoryLower = ticketData.category.toLowerCase();
            const categoryTeamMap = {
              network: 1,
              software: 2,
              hardware: 3,
            };
            
            let categoryTeamId = null;
            for (const [key, teamId] of Object.entries(categoryTeamMap)) {
              if (categoryLower.includes(key)) {
                categoryTeamId = teamId;
                break;
              }
            }

            if (categoryTeamId && categoryTeamId !== effectiveUserTeamId) {
              return NextResponse.json(
                { error: 'You can only resolve tickets assigned to your team' },
                { status: 403 }
              );
            }
          }
        }
      }
    }

    // Get the current ticket status before update to detect resolution
    const { data: currentTicket } = await supabase
      .from(SOLMAN_TABLE)
      .select('status')
      .eq('id', id)
      .single();

    const { data, error } = await supabase
      .from(SOLMAN_TABLE)
      .update(updateData)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      if (error.code === 'PGRST116') {
        return NextResponse.json(
          { error: 'Ticket not found' },
          { status: 404 }
        );
      }
      console.error('Error updating Solman ticket:', error);
      return NextResponse.json(
        { error: 'Failed to update ticket', details: error.message },
        { status: 500 }
      );
    }

    // Check if ticket was just resolved
    const previousStatus = (currentTicket?.status || '').toLowerCase();
    const newStatus = (data?.status || '').toLowerCase();
    const wasResolved = updateData.status && 
      (newStatus.includes('solved') || newStatus.includes('resolved') || newStatus.includes('closed')) &&
      !(previousStatus.includes('solved') || previousStatus.includes('resolved') || previousStatus.includes('closed'));

    return NextResponse.json({
      success: true,
      ticket: data,
      message: 'Ticket updated successfully',
      // Flag to indicate if ticket was just resolved (for KB article creation prompt)
      shouldCreateKBArticle: wasResolved && (data.resolution || data.resolution_notes)
    });
  } catch (error) {
    console.error('Solman ticket PUT error:', error);
    return NextResponse.json(
      { error: 'Internal server error', details: error.message },
      { status: 500 }
    );
  }
}

