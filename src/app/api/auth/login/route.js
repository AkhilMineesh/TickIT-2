import { NextResponse } from 'next/server';
import crypto from 'crypto';
import { createClient } from '@supabase/supabase-js';
import { generateToken } from '@/lib/jwt';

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

const USERS_TABLE = 'users';
const PASSWORD_COLUMN = 'password_hash';
const EMAIL_COLUMN = 'email';
const ROLE_COLUMN = 'role';

export async function POST(request) {
  const supabaseServer = getSupabaseServer();
  
  if (!supabaseServer) {
    return NextResponse.json(
      { success: false, error: 'Server-side Supabase client not configured.' },
      { status: 500 }
    );
  }

  try {
    const body = await request.json();
    const email = body?.email?.toString().trim().toLowerCase();
    const password = body?.password?.toString();
    const deviceInfo = body?.deviceInfo || {};
    const userAgent = request.headers.get('user-agent') || '';
    const ipAddress = request.headers.get('x-forwarded-for')?.split(',')[0] || 
                     request.headers.get('x-real-ip') || 
                     'unknown';

    if (!email || !password) {
      return NextResponse.json(
        { success: false, error: 'Email and password are required.' },
        { status: 400 }
      );
    }

    // Fetch user with group information
    const { data: userRow, error: fetchError } = await supabaseServer
      .from(USERS_TABLE)
      .select(`
        *,
        groups:group_id (group_id, group_label)
      `)
      .eq(EMAIL_COLUMN, email)
      .maybeSingle();

    if (fetchError) {
      console.error('Supabase query error:', fetchError);
      return NextResponse.json(
        { success: false, error: 'Unable to verify credentials.' },
        { status: 500 }
      );
    }

    if (!userRow) {
      return NextResponse.json(
        { success: false, error: 'Invalid email or password.' },
        { status: 401 }
      );
    }

    // Check if user has a password set
    if (!userRow[PASSWORD_COLUMN] || userRow[PASSWORD_COLUMN].trim() === '') {
      return NextResponse.json(
        { success: false, error: 'Account configuration error. Please contact support.' },
        { status: 401 }
      );
    }

    // Hash the password for comparison
    const hashedPassword = crypto
      .createHash('sha256')
      .update(password)
      .digest('hex');

    const storedHash = String(userRow[PASSWORD_COLUMN] || '').trim();
    const isStoredHash = storedHash.length === 64 && /^[a-fA-F0-9]+$/.test(storedHash);

    let passwordMatches = false;

    if (isStoredHash) {
      // Compare hashes (case-insensitive)
      passwordMatches = storedHash.toLowerCase() === hashedPassword.toLowerCase();
    } else {
      // Legacy: compare plain text
      passwordMatches = storedHash === password || 
                       storedHash.toLowerCase() === password.toLowerCase();
    }

    if (!passwordMatches) {
      return NextResponse.json(
        { success: false, error: 'Invalid email or password.' },
        { status: 401 }
      );
    }

    // Remove password_hash before including in token
    const { password_hash, ...userDataWithoutPassword } = userRow;

    // Extract group_label
    if (userDataWithoutPassword.groups) {
      const groupData = Array.isArray(userDataWithoutPassword.groups)
        ? userDataWithoutPassword.groups[0]
        : userDataWithoutPassword.groups;

      if (groupData && groupData.group_label) {
        userDataWithoutPassword.group_label = groupData.group_label;
      }
      delete userDataWithoutPassword.groups;
    }

    // Generate session token (random UUID)
    const sessionToken = crypto.randomUUID();

    // Generate JWT token (24 hour expiration)
    const tokenPayload = {
      user_id: userDataWithoutPassword.user_id,
      email: userDataWithoutPassword.email,
      role: userDataWithoutPassword.role,
      session_token: sessionToken,
    };

    const jwtToken = await generateToken(tokenPayload, 24 * 60 * 60); // 24 hours

    // Calculate expiration time
    const expiresAt = new Date();
    expiresAt.setHours(expiresAt.getHours() + 24); // 24 hours from now

    // Invalidate all other active sessions for this user (single session enforcement)
    await supabaseServer.rpc('invalidate_user_sessions_except', {
      p_user_id: userDataWithoutPassword.user_id,
      p_except_token: sessionToken,
    });

    // Create new session in database
    const { error: sessionError } = await supabaseServer
      .from('user_sessions')
      .insert({
        user_id: userDataWithoutPassword.user_id,
        session_token: sessionToken,
        device_info: deviceInfo,
        ip_address: ipAddress,
        user_agent: userAgent,
        expires_at: expiresAt.toISOString(),
        is_active: true,
      });

    if (sessionError) {
      console.error('Error creating session:', sessionError);
      // Continue anyway, but log the error
    }

    // Return JWT token and user data
    return NextResponse.json({
      success: true,
      token: jwtToken,
      user: userDataWithoutPassword,
      expiresAt: expiresAt.toISOString(),
    }, {
      status: 200,
      headers: {
        'Set-Cookie': `auth_token=${jwtToken}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=${24 * 60 * 60}`,
      },
    });
  } catch (err) {
    console.error('Auth API error:', err);
    return NextResponse.json(
      { success: false, error: 'Unexpected server error.' },
      { status: 500 }
    );
  }
}
