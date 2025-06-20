// Demo data configuration from environment variables

export const demoConfig = {
  // Default demo user credentials
  defaultUser: {
    id: process.env.DEMO_USER_ID || 'admin@macnica.co.jp',
    password: process.env.DEMO_USER_PASSWORD || 'password',
  },
  
  // Demo placeholder text for forms
  placeholders: {
    userId: process.env.DEMO_PLACEHOLDER_USER_ID || 'Test Taro',
    password: process.env.DEMO_PLACEHOLDER_PASSWORD || '!QYYIWUOEUDJOIJwedqfrfg2345',
    email: process.env.DEMO_PLACEHOLDER_EMAIL || 'test@example.com',
  },
};