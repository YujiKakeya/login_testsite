import { NextResponse } from 'next/server';
import { storage } from '@/lib/storage';

export async function GET() {
  try {
    const allUsers = storage.getAllUsers();
    const allSessions = storage.getSessions();
    
    // Return user info with session data
    const userList = allUsers.map(user => {
      // Find active sessions for this user
      const userSessions = Array.from(allSessions.entries())
        .filter(([, session]) => session.userId === user.id)
        .map(([sessionId, session]) => ({
          sessionId,
          createdAt: session.createdAt,
          expiresAt: session.expiresAt,
          isExpired: session.expiresAt < Date.now()
        }));

      return {
        id: user.id,
        hasPassword: !!user.password,
        hasPasskeys: !!(user.passkeys && user.passkeys.length > 0),
        passkeyCount: user.passkeys?.length || 0,
        sessions: userSessions,
        hasActiveSessions: userSessions.some(s => !s.isExpired)
      };
    });

    return NextResponse.json(
      { users: userList },
      { status: 200 }
    );
  } catch (error) {
    console.error('Get users error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}