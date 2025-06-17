import { NextRequest, NextResponse } from 'next/server';
import { storage } from '@/lib/storage';
import { hashPassword } from '@/lib/auth';

export async function POST(request: NextRequest) {
  try {
    const { id, password, type } = await request.json();

    if (!id || !password || type !== 'password') {
      return NextResponse.json(
        { error: 'Invalid request data' },
        { status: 400 }
      );
    }

    // Check if user already exists
    if (storage.getUser(id)) {
      return NextResponse.json(
        { error: 'User already exists' },
        { status: 409 }
      );
    }

    // Create new user
    const hashedPassword = hashPassword(password);
    storage.createUser({
      id,
      password: hashedPassword,
    });

    return NextResponse.json(
      { message: 'User registered successfully' },
      { status: 201 }
    );
  } catch (error) {
    console.error('Registration error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}