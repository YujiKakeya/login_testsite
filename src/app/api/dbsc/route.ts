import { NextRequest, NextResponse } from 'next/server';
import { generateRandomValue, DBSCUserData, dbscDatabase } from '@/lib/dbsc';
import { storage } from '@/lib/storage';
import { verifyPassword } from '@/lib/auth';
import { ERROR_MESSAGES, HTTP_STATUS } from '@/lib/constants';

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const id = formData.get('id') as string;
    const password = formData.get('password') as string;

    if (!id || !password) {
      return NextResponse.json({ error: 'Missing id or password' }, { status: 400 });
    }

    // Verify user credentials first
    const user = storage.getUser(id);
    if (!user || !user.password) {
      return NextResponse.json({ error: ERROR_MESSAGES.INVALID_CREDENTIALS }, { status: HTTP_STATUS.UNAUTHORIZED });
    }

    // Verify password
    if (!verifyPassword(password, user.password)) {
      return NextResponse.json({ error: ERROR_MESSAGES.INVALID_CREDENTIALS }, { status: HTTP_STATUS.UNAUTHORIZED });
    }

    // Only if authentication is successful, generate DBSC session
    const dbscToken = generateRandomValue();
    const challenge = generateRandomValue();
    const sessionRegistration = `(RS256);challenge="${challenge}";path="/api/dbsc/registration?dbsc=${dbscToken}";authorization="test"`;

    // Save the challenge in the in-memory database using the session token as key
    const userData = new DBSCUserData(id, password, dbscToken, challenge);
    dbscDatabase[dbscToken] = userData;

    // Create JSON response with Sec-Session-Registration header (only when authentication succeeds)
    const response = NextResponse.json({ 
      success: true, 
      message: 'DBSC authentication initiated',
      redirect: '/'
    });
    response.headers.set('Sec-Session-Registration', sessionRegistration);
    
    return response;
  } catch (error) {
    console.error('[DBSC] Error processing login request:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
