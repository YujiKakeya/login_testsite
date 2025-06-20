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
  
  // Demo display names and descriptions
  display: {
    siteName: process.env.DEMO_SITE_NAME || 'Login Test Site',
    companyName: process.env.DEMO_COMPANY_NAME || 'Macnica',
    description: process.env.DEMO_SITE_DESCRIPTION || 'Demo site for various login methods',
  },
};

// Validate configuration
if (!demoConfig.defaultUser.id || !demoConfig.defaultUser.password) {
  throw new Error('Demo user configuration is incomplete. Please check your environment variables.');
}