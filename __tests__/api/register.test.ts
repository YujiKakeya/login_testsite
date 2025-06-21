import { createMocks } from 'node-mocks-http'
import { mockStorage } from '../helpers/mock-storage'

// Mock the storage module first
jest.mock('../../src/lib/storage', () => ({
  storage: {
    getUser: jest.fn(),
    createUser: jest.fn(),
    getAllUsers: jest.fn(),
    updateUser: jest.fn(),
    deleteUser: jest.fn(),
    createSession: jest.fn(),
    getSession: jest.fn(),
    deleteSession: jest.fn(),
    initializeStorage: jest.fn(),
  },
}))

// Mock validation functions
jest.mock('../../src/lib/validation-schemas', () => ({
  validateRegistrationRequest: jest.fn(),
}))

// Import the API route after mocking
import { POST } from '../../src/app/api/register/route'
import { storage } from '../../src/lib/storage'
import { validateRegistrationRequest } from '../../src/lib/validation-schemas'

describe('/api/register', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  describe('POST', () => {
    test('正常な登録データで成功レスポンス', async () => {
      const requestBody = {
        id: 'test@example.com',
        password: 'validPassword123',
        type: 'password'
      }

      // Mock storage methods
      ;(storage.getUser as jest.Mock).mockReturnValue(undefined) // User doesn't exist
      ;(storage.createUser as jest.Mock).mockImplementation(() => {}) // Mock creation
      
      // Mock validation to return null (no error)
      ;(validateRegistrationRequest as jest.Mock).mockReturnValue(null)

      // Convert mock request to NextRequest-like object
      const mockRequest = {
        json: jest.fn().mockResolvedValue(requestBody),
        method: 'POST',
        url: 'http://localhost:3000/api/register',
        headers: new Headers({
          'Content-Type': 'application/json',
        }),
      }

      const response = await POST(mockRequest as any)
      const data = await response.json()

      expect(response.status).toBe(201)
      expect(data.message).toBe('Registration successful! Please login.')
      expect(data.data.userId).toBe('test@example.com')
      
      // Verify storage methods were called
      expect(storage.getUser).toHaveBeenCalledWith('test@example.com')
      expect(storage.createUser).toHaveBeenCalledWith({
        id: 'test@example.com',
        password: expect.any(String) // Hashed password
      })
    })

    test('重複ユーザーIDで409エラー', async () => {
      const requestBody = {
        id: 'existing@example.com',
        password: 'anotherPassword123',
        type: 'password'
      }

      // Mock storage to return existing user
      ;(storage.getUser as jest.Mock).mockReturnValue({
        id: 'existing@example.com',
        password: 'hashedPassword'
      })
      
      // Mock validation to return null (no error)
      ;(validateRegistrationRequest as jest.Mock).mockReturnValue(null)

      const mockRequest = {
        json: jest.fn().mockResolvedValue(requestBody),
        method: 'POST',
        url: 'http://localhost:3000/api/register',
        headers: new Headers({
          'Content-Type': 'application/json',
        }),
      }

      const response = await POST(mockRequest as any)
      const data = await response.json()

      expect(response.status).toBe(409)
      expect(data.error).toBe('User already exists')
    })

    test('必須フィールド欠損で400エラー', async () => {
      const requestBody = {
        id: 'test@example.com',
        type: 'password'
        // password missing
      }

      // Mock validation to return error
      ;(validateRegistrationRequest as jest.Mock).mockReturnValue('Password is required')

      const mockRequest = {
        json: jest.fn().mockResolvedValue(requestBody),
        method: 'POST',
        url: 'http://localhost:3000/api/register',
        headers: new Headers({
          'Content-Type': 'application/json',
        }),
      }

      const response = await POST(mockRequest as any)
      
      expect(response.status).toBe(400)
    })

    test('空のIDで400エラー', async () => {
      const requestBody = {
        id: '',
        password: 'validPassword123',
        type: 'password'
      }

      // Mock validation to return error
      ;(validateRegistrationRequest as jest.Mock).mockReturnValue('User ID is required')

      const mockRequest = {
        json: jest.fn().mockResolvedValue(requestBody),
        method: 'POST',
        url: 'http://localhost:3000/api/register',
        headers: new Headers({
          'Content-Type': 'application/json',
        }),
      }

      const response = await POST(mockRequest as any)
      
      expect(response.status).toBe(400)
    })

    test('無効なJSONでエラーハンドリング', async () => {
      const mockRequest = {
        json: jest.fn().mockRejectedValue(new Error('Invalid JSON')),
        method: 'POST',
        url: 'http://localhost:3000/api/register',
        headers: new Headers({
          'Content-Type': 'application/json',
        }),
      }

      const response = await POST(mockRequest as any)
      
      expect(response.status).toBe(400)
    })
  })
})