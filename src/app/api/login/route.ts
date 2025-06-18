import { NextRequest, NextResponse } from 'next/server';
import { storage } from '@/lib/storage';
import { verifyPassword } from '@/lib/auth';
import { getSessionTimeoutMs } from '@/lib/session-config';

export async function POST(request: NextRequest) {
  try {
    const { id, password } = await request.json();

    if (!id || !password) {
      return NextResponse.json(
        { error: 'ID and password are required' },
        { status: 400 }
      );
    }

    // Get user
    const user = storage.getUser(id);
    if (!user || !user.password) {
      return NextResponse.json(
        { error: 'Invalid credentials' },
        { status: 401 }
      );
    }

    // Verify password
    if (!verifyPassword(password, user.password)) {
      return NextResponse.json(
        { error: 'Invalid credentials' },
        { status: 401 }
      );
    }

    // Create session
    const sessionId = storage.createSession(id);

    // Set cookie with configured session timeout
    const timeoutMs = getSessionTimeoutMs();
    const expires = new Date();
    expires.setTime(expires.getTime() + timeoutMs);

    const response = NextResponse.json(
      { message: 'Login successful', userId: id },
      { status: 200 }
    );

    response.cookies.set('authorized_user', id, {
      expires,
      httpOnly: false,
      secure: false,
      sameSite: 'lax',
    });

    response.cookies.set('session_id', sessionId, {
      expires,
      httpOnly: false,
      secure: false,
      sameSite: 'lax',
    });

    return response;
  } catch (error) {
    console.error('Login error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}