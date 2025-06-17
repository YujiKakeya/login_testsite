// WebAuthn configuration from environment variables

export const webAuthnConfig = {
  rpName: process.env.WEBAUTHN_RP_NAME || 'Login Test Site',
  rpID: process.env.WEBAUTHN_RP_ID || 'localhost',
  origin: process.env.WEBAUTHN_ORIGIN || 'http://localhost:3000',
};

// Validate configuration
if (!webAuthnConfig.rpName || !webAuthnConfig.rpID || !webAuthnConfig.origin) {
  throw new Error('WebAuthn configuration is incomplete. Please check your environment variables.');
}