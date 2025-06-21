'use client';

import React, { useState, useEffect, useCallback, Suspense } from 'react';
import { 
  Container, 
  Paper, 
  Button, 
  Typography, 
  Box, 
  Alert, 
  CircularProgress,
  Divider
} from '@mui/material';
import { ArrowBack, Bolt, Security, Fingerprint, Password } from '@mui/icons-material';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { signalUnknownCredential } from '@/lib/webauthn-utils';
import { AuthCard } from '@/app/components/common';
import { handleWebAuthnError, handleApiResponseError, createSuccessMessage } from '@/lib/error-utils';
import { MessageType } from '@/lib/types';
import { ROUTES } from '@/lib/constants';

function LoginImmediateContent() {
  const searchParams = useSearchParams();
  const isDBSC = searchParams.get('type') === 'dbsc';
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<MessageType>(null);
  const [immediateMediationSupported, setImmediateMediationSupported] = useState<boolean | null>(null);
  const [autoLoginAttempted, setAutoLoginAttempted] = useState(false);
  const router = useRouter();


  // Standardized success message setter
  const setSuccessMessage = useCallback((text: string, redirect: boolean = true) => {
    const successMessage = redirect 
      ? createSuccessMessage(text, ROUTES.HOME, isDBSC ? 2000 : 1000)
      : { type: 'success' as const, text };
    setMessage(successMessage);
  }, [isDBSC]);

  const checkImmediateMediationSupport = useCallback(async () => {
    try {
      if ('PublicKeyCredential' in window && 'getClientCapabilities' in PublicKeyCredential) {
        const capabilities = await (PublicKeyCredential as any).getClientCapabilities();
        setImmediateMediationSupported(capabilities.immediateGet || false);
        
        if (capabilities.immediateGet) {
          setMessage({ 
            type: 'info', 
            text: 'Immediate Mediation is supported! Chrome Canary flag is enabled.' 
          });
        } else {
          setMessage({ 
            type: 'info', 
            text: 'Immediate Mediation is not supported. Enable the flag in Chrome Canary.' 
          });
        }
      } else {
        setImmediateMediationSupported(false);
        setMessage({ 
          type: 'info', 
          text: 'PublicKeyCredential.getClientCapabilities() is not supported on this browser.' 
        });
      }
    } catch {
      setImmediateMediationSupported(false);
      setMessage({ 
        type: 'info', 
        text: 'Could not detect Immediate Mediation support.' 
      });
    }
  }, []);

  const handleImmediateLogin = useCallback(async () => {
    setLoading(true);
    setMessage(null);

    try {
      // Get proper challenge from server for immediate mediation
      const challengeResponse = await fetch('/api/webauthn/authenticate/begin', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ 
          userId: 'immediate-mediation', // Special user ID for immediate mediation
          immediate: true 
        }),
      });

      let publicKeyOptions = null;
      let currentImmediateSessionId = null;
      
      if (challengeResponse.ok) {
        const options = await challengeResponse.json();
        
        // Store immediate session ID for later use in this function
        currentImmediateSessionId = options.immediateSessionId;
        
        // Convert Base64URL strings to ArrayBuffers for WebAuthn API
        publicKeyOptions = {
          ...options,
          challenge: new Uint8Array(options.challenge.data || options.challenge),
          allowCredentials: [] // For immediate mediation, don't restrict credentials
        };
        // Remove immediateSessionId from publicKey options as it's not part of WebAuthn spec
        delete publicKeyOptions.immediateSessionId;
      } else {
        // If challenge request failed, we can't proceed with passkey authentication
        setMessage({ 
          type: 'error', 
          text: 'Failed to initialize authentication. Please try again.' 
        });
        setLoading(false);
        return;
      }

      // Try immediate mediation with both passwords and passkey
      const credential = await navigator.credentials.get({
        password: true,
        publicKey: publicKeyOptions,
        mediation: 'immediate',
      } as any);

      if (credential) {
        if (credential.type === 'password') {
          // Handle password credential - verify with server
          const passwordCred = credential as any;
          
          // Verify password credentials with server (add ?dbsc=true for DBSC)
          const loginEndpoint = isDBSC ? '/api/login?dbsc=true' : '/api/login';
          const passwordVerificationResponse = await fetch(loginEndpoint, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              id: passwordCred.id,
              password: passwordCred.password,
            }),
          });

          const passwordResult = await passwordVerificationResponse.json();

          if (passwordVerificationResponse.ok && (passwordResult.success || !isDBSC)) {
            const successMessage = isDBSC 
              ? `DBSC Password login successful for: ${passwordCred.id}! Redirecting...`
              : `Password login successful for: ${passwordCred.id}! Redirecting...`;
            
            setSuccessMessage(successMessage);
            
            // Session cookies are set by server response
            const redirectDelay = isDBSC ? 2000 : 1000;
            setTimeout(() => router.push(ROUTES.HOME), redirectDelay);
          } else {
            const errorMessage = await handleApiResponseError(passwordVerificationResponse);
            setMessage(errorMessage);
          }
          
        } else if (credential.type === 'public-key') {
          // Handle passkey credential - verify with server
          const passkeyCred = credential as PublicKeyCredential;
          const response = passkeyCred.response as AuthenticatorAssertionResponse;
          
          const authenticationResponse = {
            id: passkeyCred.id,
            rawId: Array.from(new Uint8Array(passkeyCred.rawId)),
            response: {
              clientDataJSON: Array.from(new Uint8Array(response.clientDataJSON)),
              authenticatorData: Array.from(new Uint8Array(response.authenticatorData)),
              signature: Array.from(new Uint8Array(response.signature)),
              userHandle: response.userHandle ? Array.from(new Uint8Array(response.userHandle)) : null,
            },
            type: passkeyCred.type,
          };

          // Verify authentication with server (add ?dbsc=true for DBSC)
          if (!currentImmediateSessionId) {
            setMessage({ 
              type: 'error', 
              text: 'Session ID not found. Please try again.' 
            });
            return;
          }
          
          const verifyEndpoint = isDBSC 
            ? '/api/webauthn/authenticate/verify?dbsc=true' 
            : '/api/webauthn/authenticate/verify';
          const verificationResponse = await fetch(verifyEndpoint, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              authenticationResponse,
              immediateSessionId: currentImmediateSessionId, // Include the session ID for challenge lookup
            }),
          });

          const verificationResult = await verificationResponse.json();

          if (verificationResponse.ok && (verificationResult.verified || verificationResult.success)) {
            const successMessage = isDBSC 
              ? 'DBSC Passkey login successful! Redirecting...'
              : `Passkey login successful for: ${verificationResult.userId}! Redirecting...`;
            
            setSuccessMessage(successMessage);
            
            // Session cookies are set by server response
            const redirectDelay = isDBSC ? 2000 : 1000;
            setTimeout(() => router.push(ROUTES.HOME), redirectDelay);
          } else {
            // Passkey authentication failed - signal unknown credential
            await signalUnknownCredential(passkeyCred.id);
            const errorMessage = await handleApiResponseError(verificationResponse);
            setMessage(errorMessage);
          }
        }
      }
    } catch (error: any) {
      if (error.name === 'NotAllowedError') {
        setMessage({ 
          type: 'info', 
          text: 'No immediately available credentials. Please use the regular login page.' 
        });
        setTimeout(() => router.push(ROUTES.HOME), 2000);
      } else {
        const errorMessage = handleWebAuthnError(error);
        setMessage(errorMessage);
      }
    } finally {
      setLoading(false);
    }
  }, [router, isDBSC, setSuccessMessage]);

  useEffect(() => {
    checkImmediateMediationSupport();
  }, [checkImmediateMediationSupport]);

  useEffect(() => {
    // Auto-attempt immediate login when component mounts and immediate mediation is supported
    if (immediateMediationSupported === true && !autoLoginAttempted) {
      setAutoLoginAttempted(true);
      handleImmediateLogin();
    }
  }, [immediateMediationSupported, autoLoginAttempted, handleImmediateLogin]);

  // Dynamic content based on DBSC flag
  const pageTitle = isDBSC ? 'DBSC Immediate Login' : 'Immediate Login';
  const pageDescription = isDBSC 
    ? "One-click login using Chrome's Immediate Mediation with DBSC security"
    : "One-click login using Chrome's Immediate Mediation feature";
  const cardIcon = isDBSC ? Security : Bolt;
  const cardTitle = isDBSC ? 'DBSC Instant Authentication' : 'Instant Authentication';
  const cardDescription = isDBSC 
    ? 'Enhanced security with Digital Bearer Session Cookie'
    : 'Using saved passwords and passkey for immediate login';
  const buttonText = isDBSC ? 'Login Immediately with DBSC' : 'Login Immediately';
  const helperText = isDBSC 
    ? 'This will attempt to login using saved passwords or passkey with DBSC security'
    : 'This will attempt to login using saved passwords or passkey';
  const noteTitle = isDBSC ? 'DBSC Note:' : 'Note:';
  const noteText = isDBSC 
    ? 'This feature uses Digital Bearer Session Cookie for enhanced security. It requires Chrome Canary with the "Web Authentication Immediate Get" flag enabled. If no credentials are immediately available, you\'ll be redirected to the regular login page.'
    : 'This feature requires Chrome Canary with the "Web Authentication Immediate Get" flag enabled. If no credentials are immediately available, you\'ll be redirected to the regular login page.';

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
            {pageTitle}
          </Typography>
          <Typography color="text.secondary">
            {pageDescription}
          </Typography>
        </Box>

        <AuthCard 
          icon={React.createElement(cardIcon, { sx: { fontSize: 40 } })}
          title={cardTitle}
          subtitle={cardDescription}
          color="primary"
        />

        {message && (
          <Alert severity={message.type} sx={{ mb: 3 }}>
            {message.text}
          </Alert>
        )}

        <Box sx={{ mb: 3 }}>
          <Typography variant="h6" gutterBottom>
            Feature Support Status
          </Typography>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
            {immediateMediationSupported === null ? (
              <CircularProgress size={20} />
            ) : immediateMediationSupported ? (
              <Security color="success" />
            ) : (
              <Security color="error" />
            )}
            <Typography variant="body2">
              Immediate Mediation: {
                immediateMediationSupported === null 
                  ? 'Checking...' 
                  : immediateMediationSupported 
                    ? 'Supported' 
                    : 'Not Supported'
              }
            </Typography>
          </Box>
        </Box>

        <Divider sx={{ my: 3 }} />

        <Box sx={{ textAlign: 'center' }}>
          <Button
            onClick={() => {
              setAutoLoginAttempted(true);
              handleImmediateLogin();
            }}
            variant="contained"
            size="large"
            fullWidth
            disabled={loading}
            startIcon={loading ? <CircularProgress size={20} /> : <Bolt />}
            sx={{ mb: 2 }}
          >
            {loading ? 'Authenticating...' : buttonText}
          </Button>
          
          <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
            {helperText}
          </Typography>
        </Box>

        <Box sx={{ mt: 3, p: 2, bgcolor: 'info.light', borderRadius: 1 }}>
          <Typography variant="body2" color="info.contrastText">
            <strong>{noteTitle}</strong> {noteText}
          </Typography>
        </Box>

        <Box sx={{ mt: 2, p: 2, bgcolor: 'warning.light', borderRadius: 1 }}>
          <Typography variant="body2" color="warning.contrastText">
            <strong>Requirements:</strong>
          </Typography>
          <Box component="ul" sx={{ mt: 1, mb: 0 }}>
            <Typography component="li" variant="body2" color="warning.contrastText">
              <Password sx={{ fontSize: 16, mr: 1, verticalAlign: 'middle' }} />
              Passwords saved in Chrome Password Manager
            </Typography>
            <Typography component="li" variant="body2" color="warning.contrastText">
              <Fingerprint sx={{ fontSize: 16, mr: 1, verticalAlign: 'middle' }} />
              Passkey saved in Chrome, Windows Hello, or iCloud Keychain
            </Typography>
          </Box>
        </Box>
      </Paper>
    </Container>
  );
}

export default function LoginImmediatePage() {
  return (
    <Suspense fallback={
      <Container maxWidth="sm" sx={{ py: 4 }}>
        <Paper elevation={3} sx={{ p: 4, textAlign: 'center' }}>
          <CircularProgress />
          <Typography sx={{ mt: 2 }}>Loading...</Typography>
        </Paper>
      </Container>
    }>
      <LoginImmediateContent />
    </Suspense>
  );
}