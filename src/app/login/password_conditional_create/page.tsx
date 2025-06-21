'use client';

import React, { Suspense, useState, useEffect } from 'react';
import { 
  Container, 
  Paper, 
  TextField, 
  Button, 
  Typography, 
  Box, 
  Alert, 
  CircularProgress,
  Stepper,
  Step,
  StepLabel,
  Card,
  CardContent
} from '@mui/material';
import { 
  ArrowBack, 
  Login as LoginIcon, 
  Security as SecurityIcon,
  Fingerprint,
  CheckCircle,
  Error as ErrorIcon
} from '@mui/icons-material';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useFormState, useApiSubmission, validateForm, validators } from '@/lib/form-utils';
import { API_ENDPOINTS, ROUTES } from '@/lib/constants';
import { demoConfig } from '@/lib/demo-config';
import { AuthCard } from '@/app/components/common';
import type { LoginFormData } from '@/lib/types';

function LoginPasswordConditionalCreateContent() {
  const searchParams = useSearchParams();
  const isDBSC = searchParams.get('type') === 'dbsc';
  
  const [conditionalCreateStep, setConditionalCreateStep] = useState<'login' | 'checking' | 'creating' | 'success' | 'not_supported'>('login');
  const [conditionalCreateMessage, setConditionalCreateMessage] = useState<string>('');
  const [isConditionalCreateSupported, setIsConditionalCreateSupported] = useState<boolean | null>(null);
  
  const { formData, handleInputChange } = useFormState<LoginFormData>({
    id: '',
    password: '',
  });
  
  const { loading, message, submitApi } = useApiSubmission();

  // Check Conditional Create support on component mount
  useEffect(() => {
    const checkConditionalCreateSupport = async () => {
      try {
        if ('PublicKeyCredential' in window && 'getClientCapabilities' in PublicKeyCredential) {
          const capabilities = await (PublicKeyCredential as any).getClientCapabilities();
          const supported = capabilities.conditionalCreate === true;
          setIsConditionalCreateSupported(supported);
          
          if (!supported) {
            setConditionalCreateMessage('Conditional Create is not supported in this browser.');
          }
        } else {
          setIsConditionalCreateSupported(false);
          setConditionalCreateMessage('WebAuthn Conditional Create is not available in this browser.');
        }
      } catch (error) {
        console.error('Error checking Conditional Create support:', error);
        setIsConditionalCreateSupported(false);
        setConditionalCreateMessage('Failed to check Conditional Create support.');
      }
    };
    
    checkConditionalCreateSupport();
  }, []);

  const attemptConditionalCreate = async (userId: string) => {
    if (!isConditionalCreateSupported) {
      return;
    }

    try {
      setConditionalCreateStep('checking');
      setConditionalCreateMessage('Checking for passkey creation opportunity...');
      
      // Get registration options
      const optionsResponse = await fetch('/api/webauthn/register/begin', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ userId }),
      });

      if (!optionsResponse.ok) {
        throw new Error('Failed to get registration options');
      }

      const options = await optionsResponse.json();
      
      // Convert Buffer objects to ArrayBuffer for WebAuthn API
      const bufferToArrayBuffer = (buffer: any): ArrayBuffer => {
        if (buffer instanceof ArrayBuffer) {
          return buffer;
        }
        if (buffer && typeof buffer === 'object' && buffer.type === 'Buffer' && Array.isArray(buffer.data)) {
          // Convert Buffer object from server to ArrayBuffer
          return new Uint8Array(buffer.data).buffer;
        }
        if (typeof buffer === 'string') {
          // Handle base64url string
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

      const publicKeyOptions = {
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
      
      setConditionalCreateStep('creating');
      setConditionalCreateMessage('Creating passkey with Conditional Create...');
      
      // Attempt Conditional Create
      const credential = await (navigator.credentials as any).create({
        publicKey: publicKeyOptions,
        mediation: 'conditional'
      });

      if (credential) {
        // Verify the credential
        const verifyResponse = await fetch('/api/webauthn/register/verify', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            userId,
            attestationResponse: credential,
          }),
        });

        if (verifyResponse.ok) {
          setConditionalCreateStep('success');
          setConditionalCreateMessage('Passkey created successfully! Next time you can login without a password.');
        } else {
          throw new Error('Failed to verify passkey');
        }
      }

    } catch (error: any) {
      console.log('Conditional Create failed or was cancelled:', error);
      
      // Check for specific error types
      if (error.name === 'InvalidStateError') {
        setConditionalCreateMessage('Passkey already exists for this account.');
      } else if (error.name === 'NotAllowedError') {
        setConditionalCreateMessage('Passkey creation was cancelled or not allowed.');
      } else {
        setConditionalCreateMessage('Conditional Create is not available at this time.');
      }
      
      setConditionalCreateStep('not_supported');
    }
  };

  const handlePasswordLogin = async (event: React.FormEvent) => {
    event.preventDefault();
    
    try {
      // Validate form data
      const validationError = validateForm(formData, {
        id: [validators.required, (value) => validators.minLength(value, 3, 'User ID')],
        password: [validators.required]
      });

      if (validationError) {
        return;
      }

      const apiUrl = isDBSC ? '/api/login?type=dbsc' : API_ENDPOINTS.LOGIN;
      
      await submitApi(
        () => fetch(apiUrl, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(formData),
        }),
        {
          onSuccess: async () => {
            if (isDBSC) {
              // DBSC will handle the redirect with Sec-Session-Registration header
              // The browser will automatically handle the DBSC protocol
            } else {
              // Login successful - now attempt Conditional Create
              if (isConditionalCreateSupported) {
                await attemptConditionalCreate(formData.id);
              }
            }
          },
          onError: (error: string) => {
            console.error('Password conditional create login error:', error);
          },
          redirectTo: ROUTES.HOME,
          redirectDelay: 2000,
          successMessage: isDBSC 
            ? 'DBSC login initiated...' 
            : 'Login successful! Redirecting...'
        }
      );
    } catch (error: any) {
      console.error('Password conditional create login error:', error);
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
            {isDBSC ? 'Login with DBSC' : 'Login with Password'}
          </Typography>
          <Typography color="text.secondary">
            {isDBSC 
              ? 'Login with your existing credentials or passkey'
              : 'Login using your username and password'
            }
          </Typography>
        </Box>

        <AuthCard 
          icon={isDBSC ? <SecurityIcon sx={{ fontSize: 40 }} /> : <LoginIcon sx={{ fontSize: 40 }} />}
          title={isDBSC ? "DBSC Authentication" : "Password + Conditional Create"}
          subtitle={isDBSC ? "Enhanced security with Delegated Bound Session Cookies" : "Login with password and automatically create a passkey"}
          color={isDBSC ? "primary" : "secondary"}
        />

        {/* Conditional Create Support Status */}
        {isConditionalCreateSupported !== null && (
          <Card sx={{ mb: 3, bgcolor: isConditionalCreateSupported ? 'success.light' : 'warning.light' }}>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                {isConditionalCreateSupported ? (
                  <CheckCircle color="success" />
                ) : (
                  <ErrorIcon color="warning" />
                )}
                <Typography variant="body2">
                  {isConditionalCreateSupported 
                    ? 'Conditional Create is supported - passkey will be created automatically after login'
                    : 'Conditional Create is not supported in this browser'
                  }
                </Typography>
              </Box>
            </CardContent>
          </Card>
        )}

        {/* Conditional Create Progress */}
        {conditionalCreateStep !== 'login' && (
          <Card sx={{ mb: 3 }}>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2 }}>
                <Fingerprint color="primary" />
                <Typography variant="h6">Passkey Creation</Typography>
              </Box>
              
              <Stepper activeStep={conditionalCreateStep === 'checking' ? 0 : conditionalCreateStep === 'creating' ? 1 : 2} alternativeLabel>
                <Step>
                  <StepLabel>Checking Support</StepLabel>
                </Step>
                <Step>
                  <StepLabel>Creating Passkey</StepLabel>
                </Step>
                <Step>
                  <StepLabel>Completed</StepLabel>
                </Step>
              </Stepper>
              
              {conditionalCreateMessage && (
                <Alert 
                  severity={conditionalCreateStep === 'success' ? 'success' : conditionalCreateStep === 'not_supported' ? 'warning' : 'info'} 
                  sx={{ mt: 2 }}
                >
                  {conditionalCreateMessage}
                </Alert>
              )}
            </CardContent>
          </Card>
        )}

        {message && (
          <Alert severity={message.type} sx={{ mb: 3 }}>
            {message.text}
          </Alert>
        )}

        <Box component="form" onSubmit={handlePasswordLogin}>
          <TextField
            fullWidth
            label="User ID"
            value={formData.id}
            onChange={handleInputChange('id')}
            margin="normal"
            required
            disabled={loading}
            autoComplete="username"
            placeholder={demoConfig.placeholders.userId}
          />
          <TextField
            fullWidth
            label="Password"
            type="password"
            value={formData.password}
            onChange={handleInputChange('password')}
            margin="normal"
            required
            disabled={loading}
            autoComplete="current-password"
            placeholder={demoConfig.placeholders.password}
          />
          <Button
            type="submit"
            fullWidth
            variant="contained"
            size="large"
            disabled={loading}
            startIcon={loading ? <CircularProgress size={20} /> : (isDBSC ? <SecurityIcon /> : <LoginIcon />)}
            sx={{ mt: 3 }}
          >
            {loading 
              ? (isDBSC ? 'Logging in with DBSC...' : 'Logging In...') 
              : (isDBSC ? 'Login with DBSC' : 'Login')
            }
          </Button>
        </Box>

        <Box sx={{ mt: 3, textAlign: 'center' }}>
          <Typography variant="body2" color="text.secondary">
            Don&apos;t have an account?{' '}
            <Link href={ROUTES.REGISTER_PASSWORD} style={{ textDecoration: 'none' }}>
              <Typography component="span" color="primary" sx={{ textDecoration: 'underline' }}>
                Register here
              </Typography>
            </Link>
          </Typography>
        </Box>

        {isDBSC ? (
          <Box sx={{ mt: 3, p: 2, bgcolor: 'info.light', borderRadius: 1 }}>
            <Typography variant="body2" color="info.contrastText">
              <strong>DBSC Protocol:</strong> This login uses DBSC (Delegated Bound Session Cookies) protocol for enhanced security.
            </Typography>
          </Box>
        ) : (
          <Box sx={{ mt: 3, p: 2, bgcolor: 'primary.light', borderRadius: 1 }}>
            <Typography variant="body2" color="primary.contrastText">
              <strong>Conditional Create:</strong> After successful password login, a passkey will be automatically created for future passwordless authentication.
            </Typography>
          </Box>
        )}
      </Paper>
    </Container>
  );
}

export default function LoginPasswordConditionalCreatePage() {
  return (
    <Suspense fallback={
      <Container maxWidth="sm" sx={{ py: 4, textAlign: 'center' }}>
        <CircularProgress />
      </Container>
    }>
      <LoginPasswordConditionalCreateContent />
    </Suspense>
  );
}