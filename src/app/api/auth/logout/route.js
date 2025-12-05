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

export async function POST(request) {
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
      // Even if no token, clear the cookie and return success
      return NextResponse.json(
        { success: true },
        {
          headers: {
            'Set-Cookie': 'auth_token=; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=0',
          },
        }
      );
    }

    // Verify token to get session_token
    let payload;
    try {
      payload = await verifyToken(token);
    } catch (error) {
      // Token might be expired, but still clear the cookie
      return NextResponse.json(
        { success: true },
        {
          headers: {
            'Set-Cookie': 'auth_token=; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=0',
          },
        }
      );
    }

    // Invalidate session in database
    if (payload.session_token) {
      await supabaseServer
        .from('user_sessions')
        .update({ is_active: false })
        .eq('session_token', payload.session_token);
    }

    return NextResponse.json(
      { success: true },
      {
        headers: {
          'Set-Cookie': 'auth_token=; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=0',
        },
      }
    );
  } catch (err) {
    console.error('Logout error:', err);
    // Still clear the cookie even on error
    return NextResponse.json(
      { success: true },
      {
        headers: {
          'Set-Cookie': 'auth_token=; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=0',
        },
      }
    );
  }
}

