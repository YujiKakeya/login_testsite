import { NextRequest, NextResponse } from 'next/server';
import { generateRandomValue, DBSCUserData, dbscDatabase } from '@/lib/dbsc';

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const id = formData.get('id') as string;
    const password = formData.get('password') as string;

    if (!id || !password) {
      return NextResponse.json({ error: 'Missing id or password' }, { status: 400 });
    }

    // Generate a unique session token and challenge key
    const dbscToken = generateRandomValue();
    const challenge = generateRandomValue();
    const sessionRegistration = `(RS256);challenge="${challenge}";path="/api/dbsc/registration?dbsc=${dbscToken}";authorization="test"`;

    // Save the challenge in the in-memory database using the session token as key
    const userData = new DBSCUserData(id, password, dbscToken, challenge);
    dbscDatabase[dbscToken] = userData;

    // Create response with Sec-Session-Registration header
    const response = NextResponse.redirect(new URL('/', request.url));
    response.headers.set('Sec-Session-Registration', sessionRegistration);
    
    return response;
  } catch (error) {
    console.error('[DBSC] Error processing login request:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
