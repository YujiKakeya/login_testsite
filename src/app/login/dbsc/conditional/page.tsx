'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { 
  Container, 
  Paper, 
  Typography, 
  Box, 
  Button, 
  TextField,
  Alert,
  CircularProgress,
  Card,
  CardContent,
  Divider
} from '@mui/material';
import { ArrowBack, Fingerprint, Info, Security } from '@mui/icons-material';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { signalUnknownCredential } from '@/lib/webauthn-utils';
import { MessageType } from '@/lib/types';
import { demoConfig } from '@/lib/demo-config';

export default function DbscConditionalLoginPage() {
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<MessageType>(null);
  const [username, setUsername] = useState('');
  const [conditionalUISupported, setConditionalUISupported] = useState<boolean | null>(null);
  const [conditionalUIStarted, setConditionalUIStarted] = useState(false);
  const abortControllerRef = useRef<AbortController | null>(null);
  const usernameInputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();

  const checkConditionalUISupport = async () => {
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
  };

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

      const verificationResponse = await fetch('/api/webauthn/authenticate/verify?dbsc=true', {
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

      if (verificationResponse.ok && verificationResult.success) {
        setMessage({ 
          type: 'success', 
          text: `DBSC Conditional UI login successful! Redirecting...` 
        });
        
        // Wait 2 seconds before redirecting
        setTimeout(() => router.push('/'), 2000);
      } else {
        // Passkey authentication failed - signal unknown credential
        await signalUnknownCredential(credential.id);
        setMessage({ 
          type: 'error', 
          text: verificationResult.error || 'Passkey verification failed' 
        });
        // Restart conditional UI after error
        setTimeout(() => {
          setConditionalUIStarted(false);
        }, 2000);
      }
    } catch {
      setMessage({ 
        type: 'error', 
        text: 'Authentication failed' 
      });
      // Restart conditional UI after error
      setTimeout(() => {
        setConditionalUIStarted(false);
      }, 2000);
    } finally {
      setLoading(false);
    }
  }, [router]);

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
  }, []);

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

  const handleManualLogin = () => {
    // Abort conditional UI and redirect to regular DBSC passkey login
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    router.push('/login/dbsc/passkey');
  };

  return (
    <Container maxWidth="sm" sx={{ py: 4 }}>
      <Paper elevation={3} sx={{ p: 4 }}>
        <Box sx={{ mb: 3 }}>
          <Button
            component={Link}
            href="/"
            startIcon={<ArrowBack />}
            sx={{ mb: 2 }}
          >
            Back to Home
          </Button>
          <Typography variant="h4" component="h1" gutterBottom>
            DBSC Conditional UI Login
          </Typography>
          <Typography color="text.secondary">
            Smart passkey authentication with autocomplete suggestions and DBSC security
          </Typography>
        </Box>

        <Card sx={{ mb: 3, bgcolor: 'info.light' }}>
          <CardContent sx={{ textAlign: 'center' }}>
            <Security sx={{ fontSize: 40, color: 'info.contrastText', mb: 1 }} />
            <Typography variant="h6" color="info.contrastText">
              DBSC Smart Authentication
            </Typography>
            <Typography variant="body2" color="info.contrastText" sx={{ mt: 1 }}>
              Enhanced security with Digital Bearer Session Cookie
            </Typography>
          </CardContent>
        </Card>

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
            Use DBSC Passkey Login
          </Button>
          
          <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
            Switch to traditional DBSC passkey authentication without conditional UI
          </Typography>
        </Box>

        <Box sx={{ mt: 3, p: 2, bgcolor: 'warning.light', borderRadius: 1 }}>
          <Typography variant="body2" color="warning.contrastText">
            <Info sx={{ fontSize: 16, mr: 1, verticalAlign: 'middle' }} />
            <strong>How it works:</strong> Click on the username field above. 
            If you have passkey saved, they will appear as autocomplete suggestions. 
            Select a passkey to authenticate instantly with DBSC security.
          </Typography>
        </Box>

        <Box sx={{ mt: 2, p: 2, bgcolor: 'info.light', borderRadius: 1 }}>
          <Typography variant="body2" color="info.contrastText">
            <strong>DBSC + Browser Support:</strong> This feature combines Digital Bearer Session Cookie security
            with Conditional UI, requiring modern browsers with WebAuthn Conditional Mediation support 
            (Chrome 108+, Safari 16+).
          </Typography>
        </Box>
      </Paper>
    </Container>
  );
}