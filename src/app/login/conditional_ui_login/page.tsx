'use client';

import React, { useState, useEffect, useRef, useCallback, Suspense } from 'react';
import { 
  Container, 
  Paper, 
  Typography, 
  Box, 
  Button, 
  TextField,
  Alert,
  CircularProgress,
  Divider
} from '@mui/material';
import { ArrowBack, TouchApp, Fingerprint, Info, Security } from '@mui/icons-material';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { signalUnknownCredential } from '@/lib/webauthn-utils';
import { AuthCard } from '@/app/components/common';
import { handleWebAuthnError, handleApiResponseError, createSuccessMessage } from '@/lib/error-utils';
import { MessageType } from '@/lib/types';
import { demoConfig } from '@/lib/demo-config';
import { ROUTES } from '@/lib/constants';

function LoginConditionalUIContent() {
  const searchParams = useSearchParams();
  const isDBSC = searchParams.get('type') === 'dbsc';
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<MessageType>(null);
  const [username, setUsername] = useState('');
  const [conditionalUISupported, setConditionalUISupported] = useState<boolean | null>(null);
  const [conditionalUIStarted, setConditionalUIStarted] = useState(false);
  const abortControllerRef = useRef<AbortController | null>(null);
  const usernameInputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();


  // Standardized success message setter
  const setSuccessMessage = useCallback((text: string, redirect: boolean = true) => {
    const successMessage = redirect 
      ? createSuccessMessage(text, ROUTES.HOME, isDBSC ? 2000 : 1000)
      : { type: 'success' as const, text };
    setMessage(successMessage);
  }, [isDBSC]);

  const checkConditionalUISupport = useCallback(async () => {
    try {
      if ('PublicKeyCredential' in window && 'isConditionalMediationAvailable' in PublicKeyCredential) {
        const available = await PublicKeyCredential.isConditionalMediationAvailable();
        setConditionalUISupported(available);
        
        if (available) {
          setMessage({ 
            type: 'info', 
            text: 'Conditional UI is available! Passkey will appear as autocomplete suggestions.' 
          });
        } else {
          setMessage({ 
            type: 'info', 
            text: 'Conditional UI is not available on this browser/device.' 
          });
        }
      } else {
        setConditionalUISupported(false);
        setMessage({ 
          type: 'info', 
          text: 'PublicKeyCredential.isConditionalMediationAvailable() is not supported.' 
        });
      }
    } catch {
      setConditionalUISupported(false);
      setMessage({ 
        type: 'info', 
        text: 'Could not detect Conditional UI support.' 
      });
    }
  }, []);

  const handlePasskeyAuthentication = useCallback(async (credential: PublicKeyCredential, sessionId: string) => {
    setLoading(true);
    setMessage(null);

    try {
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

      const verificationResponse = await fetch(`/api/webauthn/authenticate/verify${isDBSC ? '?dbsc=true' : ''}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          authenticationResponse,
          conditionalSessionId: sessionId,
        }),
      });

      const verificationResult = await verificationResponse.json();

      if (verificationResponse.ok && (verificationResult.verified || verificationResult.success)) {
        const successMessage = isDBSC 
          ? 'DBSC Conditional UI login successful! Redirecting...'
          : `Conditional UI login successful for: ${verificationResult.userId}! Redirecting...`;
        
        setSuccessMessage(successMessage);
        const redirectDelay = isDBSC ? 2000 : 1000;
        setTimeout(() => router.push(ROUTES.HOME), redirectDelay);
      } else {
        // Passkey authentication failed - signal unknown credential
        await signalUnknownCredential(credential.id);
        const errorMessage = await handleApiResponseError(verificationResponse);
        setMessage(errorMessage);
        // Restart conditional UI after error
        setTimeout(() => {
          setConditionalUIStarted(false);
        }, 2000);
      }
    } catch (error: any) {
      const errorMessage = handleWebAuthnError(error);
      setMessage(errorMessage);
      // Restart conditional UI after error
      setTimeout(() => {
        setConditionalUIStarted(false);
      }, 2000);
    } finally {
      setLoading(false);
    }
  }, [router, isDBSC, setSuccessMessage]);

  const startConditionalUI = useCallback(async () => {
    try {
      // Abort any existing conditional UI
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }

      // Get challenge from server
      const challengeResponse = await fetch('/api/webauthn/authenticate/begin', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ 
          userId: 'conditional-ui', // Special user ID for conditional UI
          conditional: true 
        }),
      });

      if (!challengeResponse.ok) {
        console.error('Failed to get challenge for conditional UI');
        return;
      }

      const options = await challengeResponse.json();
      
      // Create abort controller after we have valid options
      const currentAbortController = new AbortController();
      abortControllerRef.current = currentAbortController;
      
      // Convert Base64URL challenge to ArrayBuffer
      const publicKeyOptions = {
        ...options,
        challenge: new Uint8Array(options.challenge.data || options.challenge),
        allowCredentials: [] // Empty for conditional UI
      };
      
      // Remove server-specific fields
      delete publicKeyOptions.conditionalSessionId;

      // Start conditional UI
      const credential = await navigator.credentials.get({
        publicKey: publicKeyOptions,
        signal: currentAbortController.signal,
        mediation: 'conditional',
      } as any);

      if (credential && credential.type === 'public-key') {
        await handlePasskeyAuthentication(credential as PublicKeyCredential, options.conditionalSessionId);
      }

    } catch (error: any) {
      if (error.name !== 'AbortError') {
        console.error('Conditional UI error:', error);
      }
    }
  }, [handlePasskeyAuthentication]);

  useEffect(() => {
    checkConditionalUISupport();
  }, [checkConditionalUISupport]);

  useEffect(() => {
    // Start conditional UI when component mounts and support is confirmed, but only once
    if (conditionalUISupported === true && !loading && !conditionalUIStarted) {
      setConditionalUIStarted(true);
      startConditionalUI();
    }
    return () => {
      // Cleanup: abort any ongoing conditional UI
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, [conditionalUISupported, loading, conditionalUIStarted, startConditionalUI]);

  const handleManualLogin = useCallback(() => {
    // Abort conditional UI and redirect to appropriate passkey login
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    const redirectPath = isDBSC ? '/login/dbsc/passkey' : '/login/passkey';
    router.push(redirectPath);
  }, [router, isDBSC]);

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
            {isDBSC ? 'DBSC Conditional UI Login' : 'Conditional UI Login'}
          </Typography>
          <Typography color="text.secondary">
            {isDBSC 
              ? 'Smart passkey authentication with autocomplete suggestions and DBSC security'
              : 'Smart passkey authentication with autocomplete suggestions'
            }
          </Typography>
        </Box>

        <AuthCard 
          icon={isDBSC ? <Security sx={{ fontSize: 40 }} /> : <TouchApp sx={{ fontSize: 40 }} />}
          title={isDBSC ? 'DBSC Smart Authentication' : 'Smart Authentication'}
          subtitle={isDBSC 
            ? 'Enhanced security with Digital Bearer Session Cookie'
            : 'Passkey appear as autocomplete suggestions when you focus on the username field'
          }
          color="info"
        />

        {message && (
          <Alert severity={message.type} sx={{ mb: 3 }}>
            {message.text}
          </Alert>
        )}

        <Box sx={{ mb: 3 }}>
          <Typography variant="h6" gutterBottom>
            Username
          </Typography>
          <TextField
            ref={usernameInputRef}
            fullWidth
            label="Enter username or select from suggestions"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            disabled={loading}
            autoComplete="username webauthn"
            placeholder={demoConfig.placeholders.userId}
            sx={{ mb: 2 }}
          />
          
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
            {conditionalUISupported === null ? (
              <CircularProgress size={20} />
            ) : conditionalUISupported ? (
              <Fingerprint color="success" />
            ) : (
              <Fingerprint color="error" />
            )}
            <Typography variant="body2">
              Conditional UI: {
                conditionalUISupported === null 
                  ? 'Checking...' 
                  : conditionalUISupported 
                    ? 'Available' 
                    : 'Not Available'
              }
            </Typography>
          </Box>
        </Box>

        <Divider sx={{ my: 3 }} />

        <Box sx={{ textAlign: 'center' }}>
          <Button
            onClick={handleManualLogin}
            variant="outlined"
            size="large"
            fullWidth
            disabled={loading}
            startIcon={<Fingerprint />}
            sx={{ mb: 2 }}
          >
            {isDBSC ? 'Use DBSC Passkey Login' : 'Use Regular Passkey Login'}
          </Button>
          
          <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
            {isDBSC 
              ? 'Switch to traditional DBSC passkey authentication without conditional UI'
              : 'Switch to traditional passkey authentication without conditional UI'
            }
          </Typography>
        </Box>

        <Box sx={{ mt: 3, p: 2, bgcolor: 'warning.light', borderRadius: 1 }}>
          <Typography variant="body2" color="warning.contrastText">
            <Info sx={{ fontSize: 16, mr: 1, verticalAlign: 'middle' }} />
            <strong>How it works:</strong> Click on the username field above. 
            If you have passkey saved, they will appear as autocomplete suggestions. 
            Select a passkey to authenticate instantly{isDBSC ? ' with DBSC security' : ''}.
          </Typography>
        </Box>

        <Box sx={{ mt: 2, p: 2, bgcolor: 'info.light', borderRadius: 1 }}>
          <Typography variant="body2" color="info.contrastText">
            <strong>{isDBSC ? 'DBSC + Browser Support:' : 'Browser Support:'}</strong> {isDBSC 
              ? 'This feature combines Digital Bearer Session Cookie security with Conditional UI, requiring modern browsers with WebAuthn Conditional Mediation support (Chrome 108+, Safari 16+).'
              : 'Conditional UI requires modern browsers with WebAuthn Conditional Mediation support (Chrome 108+, Safari 16+).'
            }
          </Typography>
        </Box>
      </Paper>
    </Container>
  );
}

export default function LoginConditionalUIPage() {
  return (
    <Suspense fallback={
      <Container maxWidth="sm" sx={{ py: 4 }}>
        <Paper elevation={3} sx={{ p: 4 }}>
          <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: 200 }}>
            <CircularProgress />
          </Box>
        </Paper>
      </Container>
    }>
      <LoginConditionalUIContent />
    </Suspense>
  );
}