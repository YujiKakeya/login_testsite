'use client';

import React, { Suspense } from 'react';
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
import { ArrowBack, Login as LoginIcon, Security as SecurityIcon } from '@mui/icons-material';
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
  
  const { formData, handleInputChange } = useFormState<LoginFormData>({
    id: '',
    password: '',
  });
  
  const { loading, message, submitApi } = useApiSubmission();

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
          onSuccess: () => {
            if (isDBSC) {
              // DBSC will handle the redirect with Sec-Session-Registration header
              // The browser will automatically handle the DBSC protocol
            } else {
              // Login successful
            }
          },
          onError: (error: string) => {
            console.error('Password conditional create login error:', error);
          },
          redirectTo: ROUTES.HOME,
          redirectDelay: isDBSC ? 500 : 2000, // DBSC uses shorter delay
          successMessage: isDBSC 
            ? 'DBSC login initiated...' 
            : 'Login successful! Redirecting...'
        }
      );
    } catch (error: any) {
      console.error('Password conditional create login error:', error);
      // Note: useApiSubmission hook handles message state internally
      // This catch is for unexpected errors outside the API call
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
          title={isDBSC ? "DBSC Authentication" : "Traditional Authentication"}
          subtitle={isDBSC ? "Enhanced security with Delegated Bound Session Cookies" : undefined}
          color={isDBSC ? "primary" : "secondary"}
        />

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

        {isDBSC && (
          <Box sx={{ mt: 3, p: 2, bgcolor: 'info.light', borderRadius: 1 }}>
            <Typography variant="body2" color="info.contrastText">
              <strong>DBSC Protocol:</strong> This login uses DBSC (Delegated Bound Session Cookies) protocol for enhanced security.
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