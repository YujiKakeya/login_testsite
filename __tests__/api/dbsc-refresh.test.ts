import { POST } from '../../src/app/api/dbsc/refresh/route'

// Mock the storage module
jest.mock('../../src/lib/storage', () => ({
  storage: {
    getDbscUserData: jest.fn(),
    setDbscChallenge: jest.fn(),
    setDbscUserToken: jest.fn(),
    createSession: jest.fn(),
  },
}))

// Mock the DBSC module
jest.mock('../../src/lib/dbsc', () => ({
  verifySessionJWT: jest.fn(),
  createDBSCResponse: jest.fn(),
  generateRandomValue: jest.fn(),
}))

// Mock the webauthn-config module
jest.mock('../../src/lib/webauthn-config', () => ({
  webAuthnConfig: {
    origin: 'http://localhost:3000',
  },
}))

// Mock the session-config module
jest.mock('../../src/lib/session-config', () => ({
  getSessionTimeoutSeconds: jest.fn().mockReturnValue(30),
}))

// Mock Next.js cookies
jest.mock('next/headers', () => ({
  cookies: jest.fn(),
}))

import { storage } from '../../src/lib/storage'
import { verifySessionJWT, createDBSCResponse, generateRandomValue } from '../../src/lib/dbsc'
import { cookies } from 'next/headers'

describe('/api/dbsc/refresh', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    
    // Mock generateRandomValue
    ;(generateRandomValue as jest.Mock).mockReturnValue('mock-challenge-12345')
    
    // Mock cookies
    const mockCookieStore = {
      set: jest.fn(),
    }
    ;(cookies as jest.Mock).mockResolvedValue(mockCookieStore)
  })

  describe('POST', () => {
    describe('No JWT provided scenarios', () => {
      test('存在しないdbscTokenに対してcontinue: falseを返す', async () => {
        // Mock storage to return no user data
        ;(storage.getDbscUserData as jest.Mock).mockReturnValue(null)

        const mockRequest = {
          url: 'http://localhost:3000/api/dbsc/refresh?dbsc=non-existent-token',
          headers: {
            get: jest.fn().mockReturnValue(null), // No JWT header
          },
        }

        const response = await POST(mockRequest as any)
        const data = await response.json()

        expect(response.status).toBe(200)
        expect(data).toEqual({
          session_identifier: 'non-existent-token',
          continue: false
        })
        expect(storage.getDbscUserData).toHaveBeenCalledWith('non-existent-token')
      })

      test('存在するdbscTokenに対してはチャレンジを返す', async () => {
        // Mock storage to return user data
        const mockUserData = {
          userid: 'test@example.com',
          password: 'hashedPassword',
          dbscToken: 'valid-token',
          challenge: 'old-challenge',
        }
        ;(storage.getDbscUserData as jest.Mock).mockReturnValue(mockUserData)
        ;(storage.setDbscChallenge as jest.Mock).mockImplementation(() => {})

        const mockRequest = {
          url: 'http://localhost:3000/api/dbsc/refresh?dbsc=valid-token',
          headers: {
            get: jest.fn().mockReturnValue(null), // No JWT header
          },
        }

        const response = await POST(mockRequest as any)
        const data = await response.json()

        expect(response.status).toBe(401)
        expect(data.error).toBe('Authentication required')
        expect(response.headers.get('Sec-Session-Challenge')).toBe('"mock-challenge-12345";id="valid-token"')
        expect(storage.setDbscChallenge).toHaveBeenCalledWith('valid-token', 'mock-challenge-12345')
      })
    })

    describe('JWT provided scenarios', () => {
      test('存在しないユーザーのJWT検証でcontinue: falseを返す', async () => {
        // Mock JWT verification to return user not found error
        ;(verifySessionJWT as jest.Mock).mockReturnValue({
          success: false,
          error: 'UserData not found for DBSC token'
        })

        const mockRequest = {
          url: 'http://localhost:3000/api/dbsc/refresh?dbsc=invalid-token',
          headers: {
            get: jest.fn().mockImplementation((header: string) => {
              if (header === 'sec-session-response') {
                return 'mock-jwt-token'
              }
              return null
            }),
          },
        }

        const response = await POST(mockRequest as any)
        const data = await response.json()

        expect(response.status).toBe(200)
        expect(data).toEqual({
          session_identifier: 'invalid-token',
          continue: false
        })
        expect(verifySessionJWT).toHaveBeenCalledWith('invalid-token', 'mock-jwt-token')
      })

      test('JWT検証成功時は正常なDBSCレスポンスを返す', async () => {
        const mockUserData = {
          userid: 'test@example.com',
          password: 'hashedPassword',
          dbscToken: 'valid-token',
          userToken: 'user-token',
          publicKey: 'public-key',
          challenge: 'challenge',
        }

        // Mock successful JWT verification
        ;(verifySessionJWT as jest.Mock).mockReturnValue({
          success: true,
          userData: mockUserData
        })

        // Mock DBSC response creation
        const mockDbscResponse = {
          session_identifier: 'valid-token',
          refresh_url: '/api/dbsc/refresh?dbsc=valid-token',
          defer_requests: true,
          scope: {
            origin: 'http://localhost:3000',
            scope_specification: [
              {
                type: 'include',
                domain: 'localhost',
                path: '/'
              }
            ]
          },
          credentials: [
            {
              type: 'cookie',
              name: 'authorized_user',
              attributes: 'Domain=localhost; Path=/; SameSite=Lax; Max-Age=30;',
            },
            {
              type: 'cookie',
              name: 'session_id',
              attributes: 'Domain=localhost; Path=/; SameSite=Lax; Max-Age=30;',
            }
          ]
        }
        ;(createDBSCResponse as jest.Mock).mockReturnValue(mockDbscResponse)

        // Mock session creation
        ;(storage.createSession as jest.Mock).mockReturnValue('mock-session-id')
        ;(storage.setDbscUserToken as jest.Mock).mockImplementation(() => {})

        const mockRequest = {
          url: 'http://localhost:3000/api/dbsc/refresh?dbsc=valid-token',
          headers: {
            get: jest.fn().mockImplementation((header: string) => {
              if (header === 'sec-session-response') {
                return 'valid-jwt-token'
              }
              return null
            }),
          },
        }

        const response = await POST(mockRequest as any)
        const data = await response.json()

        expect(response.status).toBe(200)
        expect(data).toEqual(mockDbscResponse)
        expect(verifySessionJWT).toHaveBeenCalledWith('valid-token', 'valid-jwt-token')
        expect(createDBSCResponse).toHaveBeenCalledWith(mockUserData, 'valid-token')
        expect(storage.createSession).toHaveBeenCalledWith('test@example.com')
        expect(storage.setDbscUserToken).toHaveBeenCalledWith('valid-token', 'mock-challenge-12345')
      })

      test('その他のJWT検証エラーでは400エラーを返す', async () => {
        // Mock JWT verification to return other error
        ;(verifySessionJWT as jest.Mock).mockReturnValue({
          success: false,
          error: 'JWT verification failed: Invalid signature'
        })

        const mockRequest = {
          url: 'http://localhost:3000/api/dbsc/refresh?dbsc=valid-token',
          headers: {
            get: jest.fn().mockImplementation((header: string) => {
              if (header === 'sec-session-response') {
                return 'invalid-jwt-token'
              }
              return null
            }),
          },
        }

        const response = await POST(mockRequest as any)
        const data = await response.json()

        expect(response.status).toBe(400)
        expect(data.error).toBe('JWT verification failed: Invalid signature')
        expect(verifySessionJWT).toHaveBeenCalledWith('valid-token', 'invalid-jwt-token')
      })
    })

    describe('Error handling', () => {
      test('dbscパラメータが不足している場合は400エラーを返す', async () => {
        const mockRequest = {
          url: 'http://localhost:3000/api/dbsc/refresh', // No dbsc parameter
          headers: {
            get: jest.fn().mockReturnValue(null),
          },
        }

        const response = await POST(mockRequest as any)
        const data = await response.json()

        expect(response.status).toBe(400)
        expect(data.error).toBe('Missing dbsc parameter')
      })

      test('内部エラーが発生した場合は500エラーを返す', async () => {
        // Mock storage to throw an error
        ;(storage.getDbscUserData as jest.Mock).mockImplementation(() => {
          throw new Error('Database connection failed')
        })

        const mockRequest = {
          url: 'http://localhost:3000/api/dbsc/refresh?dbsc=test-token',
          headers: {
            get: jest.fn().mockReturnValue(null),
          },
        }

        const response = await POST(mockRequest as any)
        const data = await response.json()

        expect(response.status).toBe(500)
        expect(data.error).toBe('Internal server error')
      })
    })
  })
})