// WebAuthn utility functions for manual implementation
import { webAuthnConfig } from './webauthn-config';

export function generateRandomChallenge(): string {
  const array = new Uint8Array(32);
  crypto.getRandomValues(array);
  return Buffer.from(array).toString('base64url');
}

interface UserPasskey {
  credentialID: string;
  transports?: string[];
}

export function createCredentialRequestOptions(challenge: string, userPasskeys?: UserPasskey[]) {
  const allowCredentials = userPasskeys?.map(passkey => ({
    id: Buffer.from(passkey.credentialID, 'base64url'),
    type: 'public-key' as const,
    transports: passkey.transports || ['hybrid', 'usb', 'ble', 'nfc', 'internal']
  })) || [];

  return {
    challenge: Buffer.from(challenge, 'base64url'),
    allowCredentials,
    userVerification: 'preferred' as const,
    rpId: webAuthnConfig.rpID,
    timeout: 60000,
  };
}

export function createCredentialCreationOptions(userId: string, challenge: string, excludeCredentials?: UserPasskey[]) {
  const exclude = excludeCredentials?.map(cred => ({
    id: Buffer.from(cred.credentialID, 'base64url'),
    type: 'public-key' as const,
    transports: cred.transports || ['hybrid', 'usb', 'ble', 'nfc', 'internal']
  })) || [];

  return {
    rp: {
      name: webAuthnConfig.rpName,
      id: webAuthnConfig.rpID,
    },
    user: {
      id: Buffer.from(userId),
      name: userId,
      displayName: `User ${userId}`,
    },
    challenge: Buffer.from(challenge, 'base64url'),
    pubKeyCredParams: [
      { alg: -7, type: 'public-key' as const }, // ES256
      { alg: -257, type: 'public-key' as const }, // RS256
    ],
    timeout: 60000,
    attestation: 'none' as const,
    excludeCredentials: exclude,
    authenticatorSelection: {
      residentKey: 'preferred' as const,
      userVerification: 'preferred' as const,
    },
  };
}

interface ClientDataJSON {
  challenge: string;
  origin: string;
  type: string;
}

export function parseClientDataJSON(clientDataJSON: number[]): ClientDataJSON {
  const buffer = new Uint8Array(clientDataJSON);
  const text = new TextDecoder().decode(buffer);
  return JSON.parse(text);
}

export function verifyChallenge(clientDataJSON: number[], expectedChallenge: string): boolean {
  try {
    const clientData = parseClientDataJSON(clientDataJSON);
    const receivedChallenge = clientData.challenge;
    return receivedChallenge === expectedChallenge;
  } catch {
    return false;
  }
}

export function verifyOrigin(clientDataJSON: number[], expectedOrigin: string): boolean {
  try {
    const clientData = parseClientDataJSON(clientDataJSON);
    return clientData.origin === expectedOrigin;
  } catch {
    return false;
  }
}

export function verifyType(clientDataJSON: number[], expectedType: string): boolean {
  try {
    const clientData = parseClientDataJSON(clientDataJSON);
    return clientData.type === expectedType;
  } catch {
    return false;
  }
}