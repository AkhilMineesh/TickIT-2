import { NextResponse } from 'next/server';
import { verifyToken, extractTokenFromHeader } from '@/lib/jwt';
import { createClient } from '@supabase/supabase-js';

// Server-side Supabase client
function getSupabaseServer() {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return null;
  }
  
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY,
    { auth: { persistSession: false } }
  );
}

export async function GET(request) {
  const supabaseServer = getSupabaseServer();
  
  if (!supabaseServer) {
    return NextResponse.json(
      { success: false, error: 'Server-side Supabase client not configured.' },
      { status: 500 }
    );
  }

  try {
    // Extract token from Authorization header or cookie
    const authHeader = request.headers.get('authorization');
    let token = extractTokenFromHeader(authHeader);

    // If not in header, try to get from cookie
    if (!token) {
      const cookies = request.headers.get('cookie');
      if (cookies) {
        const authCookie = cookies.split(';').find(c => c.trim().startsWith('auth_token='));
        if (authCookie) {
          token = authCookie.split('=')[1]?.trim();
        }
      }
    }

    if (!token) {
      return NextResponse.json(
        { success: false, error: 'No token provided.' },
        { status: 401 }
      );
    }

    // Verify JWT token
    let payload;
    try {
      payload = await verifyToken(token);
    } catch (error) {
      return NextResponse.json(
        { success: false, error: error.message || 'Invalid token.' },
        { status: 401 }
      );
    }

    // Check if session exists and is active in database
    // Use maybeSingle() instead of single() to handle missing sessions gracefully
    const { data: session, error: sessionError } = await supabaseServer
      .from('user_sessions')
      .select('*')
      .eq('session_token', payload.session_token)
      .eq('is_active', true)
      .maybeSingle();

    // Only return error if there's a database error (not if session is simply not found)
    if (sessionError) {
      console.error('Session lookup error:', sessionError);
      return NextResponse.json(
        { success: false, error: 'Session lookup failed.' },
        { status: 500 }
      );
    }

    if (!session) {
      return NextResponse.json(
        { success: false, error: 'Session not found or inactive.' },
        { status: 401 }
      );
    }

    // Check if session is expired
    if (new Date(session.expires_at) < new Date()) {
      // Mark session as inactive
      await supabaseServer
        .from('user_sessions')
        .update({ is_active: false })
        .eq('session_token', payload.session_token);

      return NextResponse.json(
        { success: false, error: 'Session expired.' },
        { status: 401 }
      );
    }

    // Update last_activity
    await supabaseServer
      .from('user_sessions')
      .update({ last_activity: new Date().toISOString() })
      .eq('session_token', payload.session_token);

    // Return user info from token payload
    return NextResponse.json({
      success: true,
      user: {
        user_id: payload.user_id,
        email: payload.email,
        role: payload.role,
      },
      session: {
        session_token: session.session_token,
        expires_at: session.expires_at,
      },
    });
  } catch (err) {
    console.error('Token verification error:', err);
    return NextResponse.json(
      { success: false, error: 'Unexpected server error.' },
      { status: 500 }
    );
  }
}

