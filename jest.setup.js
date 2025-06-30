// Optional: configure or set up a testing framework before each test.
// If you delete this file, remove `setupFilesAfterEnv` from `jest.config.js`

// Used for __tests__/testing-library.js
// Learn more: https://github.com/testing-library/jest-dom
import '@testing-library/jest-dom'

// Setup global Request/Response for API tests
import { Request, Response } from 'whatwg-fetch'
global.Request = Request
global.Response = Response

// Mock NextResponse for API testing
jest.mock('next/server', () => ({
  NextResponse: {
    json: jest.fn((data, init) => ({
      json: jest.fn().mockResolvedValue(data),
      status: init?.status || 200,
      headers: new Headers(),
    })),
  },
  NextRequest: jest.fn(),
}))

// Mock environment variables for testing
process.env.WEBAUTHN_RP_NAME = 'Test Login Site'
process.env.WEBAUTHN_RP_ID = 'localhost'
process.env.WEBAUTHN_ORIGIN = 'http://localhost:3000'
process.env.SESSION_TIMEOUT_SECONDS = '30'
process.env.DBSC_TOKEN_TIMEOUT_SECONDS = '30'
process.env.DEMO_USER_ID = 'test@example.com'
process.env.DEMO_USER_PASSWORD = 'testpassword'

// Mock fs module for file operations
jest.mock('fs', () => ({
  existsSync: jest.fn(),
  readFileSync: jest.fn(),
  writeFileSync: jest.fn(),
  mkdirSync: jest.fn(),
}))

// Mock js-cookie
jest.mock('js-cookie', () => ({
  get: jest.fn(),
  set: jest.fn(),
  remove: jest.fn(),
}))

// Mock Next.js router
jest.mock('next/navigation', () => ({
  useRouter: jest.fn(() => ({
    push: jest.fn(),
    back: jest.fn(),
    forward: jest.fn(),
    refresh: jest.fn(),
  })),
  usePathname: jest.fn(() => '/'),
  useSearchParams: jest.fn(() => new URLSearchParams()),
}))

// Suppress console errors during tests unless explicitly needed
const originalError = console.error
beforeAll(() => {
  console.error = (...args) => {
    if (
      typeof args[0] === 'string' &&
      args[0].includes('Warning: ReactDOM.render is no longer supported')
    ) {
      return
    }
    originalError.call(console, ...args)
  }
})

afterAll(() => {
  console.error = originalError
})