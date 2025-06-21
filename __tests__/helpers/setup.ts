// Test setup utilities

// Global test setup function
export const setupTestEnvironment = () => {
  // Mock console methods to reduce noise in tests
  const originalWarn = console.warn
  const originalError = console.error

  beforeEach(() => {
    // Clear all mocks before each test
    jest.clearAllMocks()
    
    // Reset timers
    jest.clearAllTimers()
  })

  afterEach(() => {
    // Clean up after each test
    jest.restoreAllMocks()
  })

  // Mock Date for consistent testing
  const mockDate = new Date('2024-01-01T00:00:00.000Z')
  beforeAll(() => {
    jest.useFakeTimers()
    jest.setSystemTime(mockDate)
  })

  afterAll(() => {
    jest.useRealTimers()
    console.warn = originalWarn
    console.error = originalError
  })
}

// Helper to mock fetch globally
export const mockFetchGlobally = () => {
  global.fetch = jest.fn()
}

// Helper to restore fetch
export const restoreFetch = () => {
  if (global.fetch && typeof global.fetch.mockRestore === 'function') {
    global.fetch.mockRestore()
  }
}

// Mock next/navigation router
export const mockNextRouter = () => {
  const mockPush = jest.fn()
  const mockBack = jest.fn()
  const mockForward = jest.fn()
  const mockRefresh = jest.fn()

  const router = {
    push: mockPush,
    back: mockBack, 
    forward: mockForward,
    refresh: mockRefresh,
  }

  return {
    router,
    mockPush,
    mockBack,
    mockForward,
    mockRefresh,
  }
}

// Environment variable helpers
export const setTestEnvVars = (vars: Record<string, string>) => {
  const originalEnv = process.env
  beforeAll(() => {
    process.env = { ...originalEnv, ...vars }
  })
  afterAll(() => {
    process.env = originalEnv
  })
}