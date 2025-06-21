// Mock storage implementation for testing
export class MockStorage {
  private users = new Map()
  private sessions = new Map()
  private challenges = new Map()
  private dbscTokens = new Map()

  constructor() {
    this.reset()
  }

  reset() {
    this.users.clear()
    this.sessions.clear()
    this.challenges.clear()
    this.dbscTokens.clear()
  }

  // User management
  getUser(id: string) {
    return this.users.get(id)
  }

  getAllUsers() {
    return Array.from(this.users.values())
  }

  createUser(user: any) {
    this.users.set(user.id, user)
  }

  updateUser(id: string, updates: any) {
    const user = this.users.get(id)
    if (user) {
      this.users.set(id, { ...user, ...updates })
    }
  }

  deleteUser(id: string) {
    this.users.delete(id)
  }

  // Session management
  createSession(userId: string) {
    const sessionId = `mock-session-${Date.now()}`
    const session = {
      userId,
      createdAt: Date.now(),
      expiresAt: Date.now() + 30000
    }
    this.sessions.set(sessionId, session)
    return sessionId
  }

  getSession(sessionId: string) {
    const session = this.sessions.get(sessionId)
    if (session && session.expiresAt > Date.now()) {
      return session
    }
    return undefined
  }

  deleteSession(sessionId: string) {
    this.sessions.delete(sessionId)
  }

  // Challenge management
  setChallenge(userId: string, challenge: string) {
    this.challenges.set(userId, { challenge, timestamp: Date.now() })
  }

  getChallenge(userId: string) {
    const entry = this.challenges.get(userId)
    if (entry && Date.now() - entry.timestamp < 300000) { // 5 minutes
      return entry.challenge
    }
    return undefined
  }

  clearChallenge(userId: string) {
    this.challenges.delete(userId)
  }

  // Initialization
  initializeStorage() {
    this.reset()
    // Add default user
    this.createUser({
      id: process.env.DEMO_USER_ID || 'admin@test.com',
      password: '$2b$10$mock.hash.for.demo.user'
    })
  }
}

export const mockStorage = new MockStorage()