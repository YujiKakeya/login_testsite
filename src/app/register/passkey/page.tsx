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
  CircularProgress 
} from '@mui/material';
import { ArrowBack, Fingerprint } from '@mui/icons-material';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { MessageType } from '@/lib/types';
import { demoConfig } from '@/lib/demo-config';
// Using native navigator.credentials API

export default function RegisterPasskey() {
  const [userId, setUserId] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<MessageType>(null);
  const router = useRouter();

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    
    if (!userId.trim()) {
      setMessage({ type: 'error', text: 'User ID is required' });
      return;
    }

    setLoading(true);
    setMessage(null);

    try {
      // Step 1: Get registration options from server
      const optionsResponse = await fetch('/api/webauthn/register/begin', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ userId }),
      });

      if (!optionsResponse.ok) {
        const error = await optionsResponse.json();
        throw new Error(error.message || 'Failed to get registration options');
      }

      const options = await optionsResponse.json();

      // Convert Base64URL strings to ArrayBuffers for WebAuthn API
      const processedOptions = {
        ...options,
        challenge: new Uint8Array(options.challenge.data || options.challenge),
        user: {
          ...options.user,
          id: new Uint8Array(options.user.id.data || options.user.id)
        },
        excludeCredentials: options.excludeCredentials?.map((cred: { id: { data?: number[] } | number[]; type: string; transports?: string[] }) => ({
          ...cred,
          id: new Uint8Array(Array.isArray(cred.id) ? cred.id : (cred.id.data || []))
        })) || []
      };

      // Step 2: Start WebAuthn registration using native API
      const credential = await navigator.credentials.create({
        publicKey: processedOptions
      }) as PublicKeyCredential;

      // Format the credential response for the server
      const response = credential.response as AuthenticatorAttestationResponse;
      const attestationResponse = {
        id: credential.id,
        rawId: Array.from(new Uint8Array(credential.rawId)),
        response: {
          clientDataJSON: Array.from(new Uint8Array(response.clientDataJSON)),
          attestationObject: Array.from(new Uint8Array(response.attestationObject)),
        },
        type: credential.type,
      };

      // Step 3: Verify registration with server
      const verificationResponse = await fetch('/api/webauthn/register/verify', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          userId,
          attestationResponse,
        }),
      });

      const verificationResult = await verificationResponse.json();

      if (verificationResponse.ok && verificationResult.verified) {
        setMessage({ type: 'success', text: 'Passkey registration successful!' });
        setUserId('');
        setTimeout(() => router.push('/'), 1500);
      } else {
        setMessage({ type: 'error', text: verificationResult.error || 'Registration verification failed' });
      }
    } catch (error: unknown) {
      console.error('Registration error:', error);
      const err = error as { name?: string; message?: string };
      if (err.name === 'NotAllowedError') {
        setMessage({ type: 'error', text: 'Registration was cancelled or not allowed' });
      } else if (err.name === 'NotSupportedError') {
        setMessage({ type: 'error', text: 'Passkey is not supported on this device/browser' });
      } else {
        setMessage({ type: 'error', text: err.message || 'Registration failed' });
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
            Register with Passkey
          </Typography>
          <Typography color="text.secondary">
            Create a new account using modern passkey authentication
          </Typography>
        </Box>

        {message && (
          <Alert severity={message.type} sx={{ mb: 3 }}>
            {message.text}
          </Alert>
        )}

        <Box component="form" onSubmit={handleSubmit}>
          <TextField
            fullWidth
            label="User ID"
            value={userId}
            onChange={(e) => setUserId(e.target.value)}
            margin="normal"
            required
            disabled={loading}
            helperText="Choose a unique identifier for your account"
            placeholder={demoConfig.placeholders.userId}
          />
          <Button
            type="submit"
            fullWidth
            variant="contained"
            size="large"
            disabled={loading}
            startIcon={loading ? <CircularProgress size={20} /> : <Fingerprint />}
            sx={{ mt: 3 }}
          >
            {loading ? 'Creating Passkey...' : 'Create Passkey'}
          </Button>
        </Box>

        <Box sx={{ mt: 3, p: 2, bgcolor: 'info.light', borderRadius: 1 }}>
          <Typography variant="body2" color="info.contrastText">
            <strong>Note:</strong> Your device will prompt you to create a passkey using your fingerprint, face, or device PIN. 
            This passkey will be stored securely on your device.
          </Typography>
        </Box>
      </Paper>
    </Container>
  );
}