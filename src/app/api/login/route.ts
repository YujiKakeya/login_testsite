import { NextRequest, NextResponse } from 'next/server';
import { storage } from '@/lib/storage';
import { verifyPassword } from '@/lib/auth';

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

    // Set cookie with 30-second expiration
    const expires = new Date();
    expires.setSeconds(expires.getSeconds() + 30);

    const response = NextResponse.json(
      { message: 'Login successful', userId: id },
      { status: 200 }
    );

    response.cookies.set('authorized_user', id, {
      expires,
      httpOnly: false, // Accessible via JavaScript as specified
      secure: false, // Not required as specified
      sameSite: 'lax',
    });

    response.cookies.set('session_id', sessionId, {
      expires,
      httpOnly: false, // Disabled for test site to allow JS access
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