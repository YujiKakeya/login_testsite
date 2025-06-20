'use client';

import { useState } from 'react';
import { 
  Container, 
  Paper, 
  TextField, 
  Button, 
  Typography, 
  Box, 
  Alert, 
  CircularProgress,
  Card,
  CardContent
} from '@mui/material';
import { ArrowBack, Fingerprint, Security } from '@mui/icons-material';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { signalUnknownCredential } from '@/lib/webauthn-utils';
import { MessageType } from '@/lib/types';
import { demoConfig } from '@/lib/demo-config';

export default function LoginDbscPasskeyPage() {
  const [userId, setUserId] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<MessageType>(null);
  const router = useRouter();

  const handleDbscPasskeyLogin = async () => {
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
        const error = await optionsResponse.json();
        if (optionsResponse.status === 404) {
          setMessage({ type: 'error', text: 'User not found. Please check your User ID.' });
          return;
        } else if (optionsResponse.status === 400 && error.error.includes('No passkey')) {
          setMessage({ type: 'error', text: 'No passkey registered for this user. Please register a passkey first.' });
          return;
        }
        throw new Error(error.error || 'Failed to get authentication options');
      }

      const options = await optionsResponse.json();

      // Convert Base64URL strings to ArrayBuffers for WebAuthn API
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

      // Format the credential response for the server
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

      // Step 3: Verify authentication with server using DBSC
      const verificationResponse = await fetch('/api/webauthn/authenticate/verify?dbsc=true', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          authenticationResponse,
        }),
      });

      const verificationResult = await verificationResponse.json();

      if (verificationResponse.ok && verificationResult.success) {
        setMessage({ type: 'success', text: 'DBSC Passkey login successful! Redirecting...' });
        // Wait 2 seconds before redirecting
        setTimeout(() => router.push('/'), 2000);
      } else {
        // Authentication failed - signal unknown credential to browser
        await signalUnknownCredential(credential.id);
        setMessage({ type: 'error', text: verificationResult.error || 'Authentication verification failed' });
      }
    } catch (error: any) {
      console.error('Authentication error:', error);
      if (error.name === 'NotAllowedError') {
        setMessage({ type: 'error', text: 'Authentication was cancelled or not allowed' });
      } else if (error.name === 'NotSupportedError') {
        setMessage({ type: 'error', text: 'Passkey is not supported on this device/browser' });
      } else {
        setMessage({ type: 'error', text: error.message || 'Authentication failed' });
      }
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
            href="/"
            startIcon={<ArrowBack />}
            sx={{ mb: 2 }}
          >
            Back to Home
          </Button>
          <Typography variant="h4" component="h1" gutterBottom>
            DBSC Passkey Login
          </Typography>
          <Typography color="text.secondary">
            Login using your saved passkey with DBSC (Digital Bearer Session Cookie)
          </Typography>
        </Box>

        <Card sx={{ mb: 3, bgcolor: 'secondary.light' }}>
          <CardContent sx={{ textAlign: 'center' }}>
            <Security sx={{ fontSize: 40, color: 'secondary.contrastText', mb: 1 }} />
            <Typography variant="h6" color="secondary.contrastText">
              DBSC Passwordless Authentication
            </Typography>
            <Typography variant="body2" color="secondary.contrastText" sx={{ mt: 1 }}>
              Enhanced security with Digital Bearer Session Cookie
            </Typography>
          </CardContent>
        </Card>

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
            helperText="Enter your User ID to authenticate with DBSC passkey"
            placeholder={demoConfig.placeholders.userId}
          />
          <Button
            onClick={handleDbscPasskeyLogin}
            fullWidth
            variant="contained"
            size="large"
            disabled={loading}
            startIcon={loading ? <CircularProgress size={20} /> : <Fingerprint />}
            sx={{ mt: 3 }}
          >
            {loading ? 'Authenticating...' : 'Login with DBSC Passkey'}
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
            <strong>DBSC Note:</strong> This login method uses Digital Bearer Session Cookie for enhanced security. 
            Your device will prompt you to use your fingerprint, face, or device PIN to authenticate.
          </Typography>
        </Box>
      </Paper>
    </Container>
  );
}