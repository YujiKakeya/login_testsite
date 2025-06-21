'use client';

import React, { useState, useCallback, Suspense } from 'react';
import { 
  Container, 
  Paper, 
  TextField, 
  Button, 
  Typography, 
  Box, 
  Alert, 
  CircularProgress
} from '@mui/material';
import { ArrowBack, Fingerprint, Security } from '@mui/icons-material';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { signalUnknownCredential } from '@/lib/webauthn-utils';
import { AuthCard } from '@/app/components/common';
import { handleWebAuthnError, handleApiResponseError, createSuccessMessage } from '@/lib/error-utils';
import { MessageType } from '@/lib/types';
import { demoConfig } from '@/lib/demo-config';
import { ROUTES } from '@/lib/constants';

function LoginPasskeyContent() {
  const searchParams = useSearchParams();
  const isDBSC = searchParams.get('type') === 'dbsc';
  const [userId, setUserId] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<MessageType>(null);
  const router = useRouter();

  // Standardized success message setter
  const setSuccessMessage = useCallback((text: string, redirect: boolean = true) => {
    const successMessage = redirect 
      ? createSuccessMessage(text, ROUTES.HOME, 2000)
      : { type: 'success' as const, text };
    setMessage(successMessage);
  }, []);

  const handlePasskeyLogin = async () => {
    if (!userId.trim()) {
      setMessage({ type: 'error', text: 'Please enter your User ID first' });
      return;
    }

    setLoading(true);
    setMessage(null);

    try {
      // Step 1: Get authentication options from server with user ID
      const optionsResponse = await fetch('/api/webauthn/authenticate/begin', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ userId }),
      });

      if (!optionsResponse.ok) {
        const errorMessage = await handleApiResponseError(optionsResponse);
        setMessage(errorMessage);
        return;
      }

      const options = await optionsResponse.json();

      // Convert server response format to WebAuthn API format
      // Server sends data as arrays or objects with data arrays, but WebAuthn expects Uint8Arrays
      const processedOptions = {
        ...options,
        challenge: new Uint8Array(options.challenge.data || options.challenge),
        allowCredentials: options.allowCredentials?.map((cred: { id: { data?: number[] } | number[]; type: string; transports?: string[] }) => ({
          ...cred,
          id: new Uint8Array(Array.isArray(cred.id) ? cred.id : (cred.id.data || []))
        })) || []
      };

      // Step 2: Start WebAuthn authentication using native API
      const credential = await navigator.credentials.get({
        publicKey: processedOptions
      }) as PublicKeyCredential;

      // Convert WebAuthn credential response to JSON-serializable format for server
      // ArrayBuffers need to be converted to arrays for JSON transmission
      const response = credential.response as AuthenticatorAssertionResponse;
      const authenticationResponse = {
        id: credential.id,
        rawId: Array.from(new Uint8Array(credential.rawId)),
        response: {
          clientDataJSON: Array.from(new Uint8Array(response.clientDataJSON)),
          authenticatorData: Array.from(new Uint8Array(response.authenticatorData)),
          signature: Array.from(new Uint8Array(response.signature)),
          userHandle: response.userHandle ? Array.from(new Uint8Array(response.userHandle)) : null,
        },
        type: credential.type,
      };

      // Step 3: Verify authentication with server
      const apiUrl = isDBSC ? '/api/webauthn/authenticate/verify?dbsc=true' : '/api/webauthn/authenticate/verify';
      const verificationResponse = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          authenticationResponse,
        }),
      });

      const verificationResult = await verificationResponse.json();

      if (verificationResponse.ok && (verificationResult.verified || verificationResult.success)) {
        const successMessage = isDBSC 
          ? 'DBSC Passkey login successful! Redirecting...' 
          : 'Passkey login successful! Redirecting...';
        setSuccessMessage(successMessage);
        setTimeout(() => router.push(ROUTES.HOME), 2000);
      } else {
        // Authentication failed - signal to browser that this credential is not recognized
        // This helps improve future authentication UI by removing invalid credentials
        await signalUnknownCredential(credential.id);
        const errorMessage = await handleApiResponseError(verificationResponse);
        setMessage(errorMessage);
      }
    } catch (error: any) {
      const errorMessage = handleWebAuthnError(error);
      setMessage(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Container maxWidth="sm" sx={{ py: 4 }}>
      <Paper elevation={3} sx={{ p: 4 }}>
        <Box sx={{ mb: 3 }}>
          <Button
            component={Link}
            href={ROUTES.HOME}
            startIcon={<ArrowBack />}
            sx={{ mb: 2 }}
          >
            Back to Home
          </Button>
          <Typography variant="h4" component="h1" gutterBottom>
            {isDBSC ? 'DBSC Passkey Login' : 'Login with Passkey'}
          </Typography>
          <Typography color="text.secondary">
            {isDBSC 
              ? 'Login using your saved passkey with DBSC (Digital Bearer Session Cookie)'
              : 'Login using your saved passkey for passwordless authentication'
            }
          </Typography>
        </Box>

        <AuthCard 
          icon={isDBSC ? <Security sx={{ fontSize: 40 }} /> : <Fingerprint sx={{ fontSize: 40 }} />}
          title={isDBSC ? "DBSC Passwordless Authentication" : "Passwordless Authentication"}
          subtitle={isDBSC ? "Enhanced security with Digital Bearer Session Cookie" : "Secure authentication using biometrics or device PIN"}
          color="secondary"
        />

        {message && (
          <Alert severity={message.type} sx={{ mb: 3 }}>
            {message.text}
          </Alert>
        )}

        <Box>
          <TextField
            fullWidth
            label="User ID"
            value={userId}
            onChange={(e) => setUserId(e.target.value)}
            margin="normal"
            required
            disabled={loading}
            helperText={isDBSC ? 'Enter your User ID to authenticate with DBSC passkey' : 'Enter your User ID to authenticate with passkey'}
            placeholder={demoConfig.placeholders.userId}
          />
          <Button
            onClick={handlePasskeyLogin}
            fullWidth
            variant="contained"
            size="large"
            disabled={loading}
            startIcon={loading ? <CircularProgress size={20} /> : <Fingerprint />}
            sx={{ mt: 3 }}
          >
            {loading ? 'Authenticating...' : (isDBSC ? 'Login with DBSC Passkey' : 'Login with Passkey')}
          </Button>
        </Box>

        <Box sx={{ mt: 3, textAlign: 'center' }}>
          <Typography variant="body2" color="text.secondary">
            Don&apos;t have a passkey?{' '}
            <Link href="/register/passkey" style={{ textDecoration: 'none' }}>
              <Typography component="span" color="primary" sx={{ textDecoration: 'underline' }}>
                Register here
              </Typography>
            </Link>
          </Typography>
        </Box>

        <Box sx={{ mt: 3, p: 2, bgcolor: 'info.light', borderRadius: 1 }}>
          <Typography variant="body2" color="info.contrastText">
            <strong>{isDBSC ? 'DBSC Note:' : 'Note:'}</strong> {isDBSC 
              ? 'This login method uses Digital Bearer Session Cookie for enhanced security. Your device will prompt you to use your fingerprint, face, or device PIN to authenticate.'
              : 'Your device will prompt you to use your fingerprint, face, or device PIN to authenticate. Make sure you have registered a passkey for this User ID.'
            }
          </Typography>
        </Box>
      </Paper>
    </Container>
  );
}

export default function LoginPasskeyPage() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <LoginPasskeyContent />
    </Suspense>
  );
}