import React, { ReactElement } from 'react'
import { render, RenderOptions } from '@testing-library/react'
import { ThemeProvider } from '@mui/material/styles'
import { createTheme } from '@mui/material/styles'

// Create a theme for testing
const testTheme = createTheme({
  palette: {
    mode: 'light',
  },
})

// Custom render function that includes providers
const AllTheProviders = ({ children }: { children: React.ReactNode }) => {
  return (
    <ThemeProvider theme={testTheme}>
      {children}
    </ThemeProvider>
  )
}

const customRender = (
  ui: ReactElement,
  options?: Omit<RenderOptions, 'wrapper'>,
) => render(ui, { wrapper: AllTheProviders, ...options })

// re-export everything
export * from '@testing-library/react'

// override render method
export { customRender as render }

// Helper functions for common test scenarios
export const createMockUser = (overrides = {}) => ({
  id: 'test@example.com',
  password: '$2b$10$test.hash.password',
  ...overrides,
})

export const createMockSession = (overrides = {}) => ({
  userId: 'test@example.com',
  createdAt: Date.now(),
  expiresAt: Date.now() + 30000,
  ...overrides,
})

export const waitForLoadingToFinish = () => 
  new Promise(resolve => setTimeout(resolve, 100))

// Mock fetch function for API tests
export const createMockFetch = (response: any, options: { status?: number; ok?: boolean } = {}) => {
  const { status = 200, ok = true } = options
  return jest.fn().mockResolvedValue({
    ok,
    status,
    json: jest.fn().mockResolvedValue(response),
  })
}