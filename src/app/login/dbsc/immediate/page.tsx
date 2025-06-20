'use client';

import { useState, useEffect, useCallback } from 'react';
import { 
  Container, 
  Paper, 
  Button, 
  Typography, 
  Box, 
  Alert, 
  CircularProgress,
  Card,
  CardContent,
  Divider
} from '@mui/material';
import { ArrowBack, Bolt, Security, Fingerprint, Password } from '@mui/icons-material';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { signalUnknownCredential } from '@/lib/webauthn-utils';
import { MessageType } from '@/lib/types';

export default function DbscImmediateLoginPage() {
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<MessageType>(null);
  const [immediateMediationSupported, setImmediateMediationSupported] = useState<boolean | null>(null);
  const [autoLoginAttempted, setAutoLoginAttempted] = useState(false);
  const router = useRouter();

  const checkImmediateMediationSupport = async () => {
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
  };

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
          // Handle password credential - verify with DBSC server
          const passwordCred = credential as any;
          
          // Verify password credentials with DBSC server
          const passwordVerificationResponse = await fetch('/api/login?dbsc=true', {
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

          if (passwordVerificationResponse.ok && passwordResult.success) {
            setMessage({ 
              type: 'success', 
              text: `DBSC Password login successful for: ${passwordCred.id}! Redirecting...` 
            });
            
            // Wait 2 seconds before redirecting
            setTimeout(() => router.push('/'), 2000);
          } else {
            setMessage({ 
              type: 'error', 
              text: passwordResult.error || 'Password verification failed' 
            });
          }
          
        } else if (credential.type === 'public-key') {
          // Handle passkey credential - verify with DBSC server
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

          // Verify authentication with DBSC server
          if (!currentImmediateSessionId) {
            setMessage({ 
              type: 'error', 
              text: 'Session ID not found. Please try again.' 
            });
            return;
          }
          
          const verificationResponse = await fetch('/api/webauthn/authenticate/verify?dbsc=true', {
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

          if (verificationResponse.ok && verificationResult.success) {
            setMessage({ 
              type: 'success', 
              text: `DBSC Passkey login successful! Redirecting...` 
            });
            
            // Wait 2 seconds before redirecting
            setTimeout(() => router.push('/'), 2000);
          } else {
            // Passkey authentication failed - signal unknown credential
            await signalUnknownCredential(passkeyCred.id);
            setMessage({ 
              type: 'error', 
              text: verificationResult.error || 'Passkey verification failed' 
            });
          }
        }
      }
    } catch (error: any) {
      
      if (error.name === 'NotAllowedError') {
        setMessage({ 
          type: 'info', 
          text: 'No immediately available credentials. Please use the regular login page.' 
        });
        setTimeout(() => router.push('/'), 2000);
      } else if (error.name === 'NotSupportedError') {
        setMessage({ 
          type: 'error', 
          text: 'Immediate mediation is not supported on this browser/device.' 
        });
      } else {
        setMessage({ 
          type: 'error', 
          text: error.message || 'Immediate login failed' 
        });
      }
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    checkImmediateMediationSupport();
  }, []);

  useEffect(() => {
    // Auto-attempt immediate login when component mounts and immediate mediation is supported
    if (immediateMediationSupported === true && !autoLoginAttempted) {
      setAutoLoginAttempted(true);
      handleImmediateLogin();
    }
  }, [immediateMediationSupported, autoLoginAttempted, handleImmediateLogin]);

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
            DBSC Immediate Login
          </Typography>
          <Typography color="text.secondary">
            One-click login using Chrome&apos;s Immediate Mediation with DBSC security
          </Typography>
        </Box>

        <Card sx={{ mb: 3, bgcolor: 'primary.light' }}>
          <CardContent sx={{ textAlign: 'center' }}>
            <Security sx={{ fontSize: 40, color: 'primary.contrastText', mb: 1 }} />
            <Typography variant="h6" color="primary.contrastText">
              DBSC Instant Authentication
            </Typography>
            <Typography variant="body2" color="primary.contrastText" sx={{ mt: 1 }}>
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
            {loading ? 'Authenticating...' : 'Login Immediately with DBSC'}
          </Button>
          
          <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
            This will attempt to login using saved passwords or passkey with DBSC security
          </Typography>
        </Box>

        <Box sx={{ mt: 3, p: 2, bgcolor: 'info.light', borderRadius: 1 }}>
          <Typography variant="body2" color="info.contrastText">
            <strong>DBSC Note:</strong> This feature uses Digital Bearer Session Cookie for enhanced security.
            It requires Chrome Canary with the &quot;Web Authentication Immediate Get&quot; flag enabled. 
            If no credentials are immediately available, you&apos;ll be redirected to the regular login page.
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