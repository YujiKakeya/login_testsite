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

export function createCredentialRequestOptions(challenge: string, userPasskey?: UserPasskey[]) {
  const allowCredentials = userPasskey?.map(passkey => ({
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

// Client-side WebAuthn utilities
export async function signalUnknownCredential(credentialId: string, rpId?: string): Promise<void> {
  try {
    if ('PublicKeyCredential' in window && 'getClientCapabilities' in PublicKeyCredential) {
      const capabilities = await (PublicKeyCredential as any).getClientCapabilities();
      if (capabilities.signalUnknownCredential) {
        let effectiveRpId = rpId;
        
        // If rpId not provided, get it from WebAuthn config
        if (!effectiveRpId) {
          const configResponse = await fetch('/api/webauthn/config');
          if (configResponse.ok) {
            const config = await configResponse.json();
            effectiveRpId = config.rpID;
          }
        }

        if (effectiveRpId) {
          await (PublicKeyCredential as any).signalUnknownCredential({
            rpId: effectiveRpId,
            credentialId
          });
        }
      }
    }
  } catch (error) {
    console.warn('Failed to signal unknown credential:', error);
  }
}

export async function signalUnknownCredentials(credentialIds: string[], rpId: string): Promise<void> {
  try {
    if ('PublicKeyCredential' in window && 'getClientCapabilities' in PublicKeyCredential) {
      const capabilities = await (PublicKeyCredential as any).getClientCapabilities();
      if (capabilities.signalUnknownCredential) {
        for (const credentialId of credentialIds) {
          await signalUnknownCredential(credentialId, rpId);
        }
      }
    }
  } catch (error) {
    console.warn('Failed to signal unknown credentials:', error);
  }
}

// WebAuthn credential processing utilities
export function processWebAuthnCredential(credential: PublicKeyCredential) {
  const response = credential.response as AuthenticatorAttestationResponse;
  return {
    id: credential.id,
    rawId: Array.from(new Uint8Array(credential.rawId)),
    response: {
      clientDataJSON: Array.from(new Uint8Array(response.clientDataJSON)),
      attestationObject: Array.from(new Uint8Array(response.attestationObject)),
    },
    type: credential.type,
  };
}

export function processWebAuthnOptions(options: any) {
  const bufferToArrayBuffer = (buffer: any): ArrayBuffer => {
    if (buffer instanceof ArrayBuffer) {
      return buffer;
    }
    if (buffer && typeof buffer === 'object' && buffer.type === 'Buffer' && Array.isArray(buffer.data)) {
      return new Uint8Array(buffer.data).buffer;
    }
    if (typeof buffer === 'string') {
      const base64 = buffer.replace(/-/g, '+').replace(/_/g, '/');
      const padding = base64.length % 4;
      const paddedBase64 = base64 + '='.repeat(padding ? 4 - padding : 0);
      const binary = atob(paddedBase64);
      const arrayBuffer = new ArrayBuffer(binary.length);
      const view = new Uint8Array(arrayBuffer);
      for (let i = 0; i < binary.length; i++) {
        view[i] = binary.charCodeAt(i);
      }
      return arrayBuffer;
    }
    throw new Error('Unsupported buffer type');
  };

  return {
    ...options,
    challenge: bufferToArrayBuffer(options.challenge),
    user: {
      ...options.user,
      id: bufferToArrayBuffer(options.user.id)
    },
    excludeCredentials: options.excludeCredentials?.map((cred: any) => ({
      ...cred,
      id: bufferToArrayBuffer(cred.id)
    })) || []
  };
}

// Signature verification using SimpleWebAuthn
import { verifyAuthenticationResponse } from '@simplewebauthn/server';

interface StoredPasskey {
  credentialID: string;
  credentialPublicKey: ArrayBuffer;
  counter: number;
  credentialDeviceType: string;
  credentialBackedUp: boolean;
  transports?: string[];
}

export async function verifyAuthenticatorSignature(
  authenticationResponse: any,
  storedPasskey: StoredPasskey,
  expectedChallenge: string,
  expectedOrigin: string,
  expectedRPID: string
): Promise<{ verified: boolean; newCounter?: number }> {
  try {
    const verification = await verifyAuthenticationResponse({
      response: authenticationResponse,
      expectedChallenge,
      expectedOrigin,
      expectedRPID,
      credential: {
        id: storedPasskey.credentialID,
        publicKey: new Uint8Array(storedPasskey.credentialPublicKey),
        counter: storedPasskey.counter,
        transports: storedPasskey.transports as any
      },
      requireUserVerification: false // Keep existing behavior
    });

    return {
      verified: verification.verified,
      newCounter: verification.authenticationInfo?.newCounter
    };
  } catch (error) {
    console.error('Signature verification error:', error);
    return { verified: false };
  }
}