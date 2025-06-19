'use client';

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
import { ArrowBack, Login as LoginIcon } from '@mui/icons-material';
import Link from 'next/link';
import { useFormState, useApiSubmission, validateForm, validators } from '@/lib/form-utils';
import { ROUTES } from '@/lib/constants';
import type { LoginFormData } from '@/lib/types';
export default function DBSCLoginPage() {
  const { formData, handleInputChange } = useFormState<LoginFormData>({
    id: '',
    password: '',
  });
  
  const { loading, message, submitApi } = useApiSubmission();

  const handlePasswordLogin = async (event: React.FormEvent) => {
    event.preventDefault();
    
    // Validate form data
    const validationError = validateForm(formData, {
      id: [validators.required, (value) => validators.minLength(value, 3, 'User ID')],
      password: [validators.required]
    });

    if (validationError) {
      return;
    }

    await submitApi(
      async () => {
        // Create form data for DBSC login
        const form = new FormData();
        form.append('id', formData.id);
        form.append('password', formData.password);

        return fetch('/api/dbsc', {
          method: 'POST',
          body: form,
        });
      },
      {
        onSuccess: () => {
          // DBSC will handle the redirect with Sec-Session-Registration header
          // The browser will automatically handle the DBSC protocol
        },
        redirectTo: ROUTES.HOME,
        redirectDelay: 1000,
        successMessage: 'DBSC login initiated...'
      }
    );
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
            Login with DBSC
          </Typography>
          <Typography color="text.secondary">
            Login with your existing credentials or passkey
          </Typography>
        </Box>

        <Card sx={{ mb: 3, bgcolor: 'primary.light' }}>
          <CardContent sx={{ textAlign: 'center' }}>
            <LoginIcon sx={{ fontSize: 40, color: 'primary.contrastText', mb: 1 }} />
            <Typography variant="h6" color="primary.contrastText">
              DBSC Authentication
            </Typography>
          </CardContent>
        </Card>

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
            placeholder="Test Taro"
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
            placeholder="!QYYIWUOEUDJOIJwedqfrfg2345"
          />
          <Button
            type="submit"
            fullWidth
            variant="contained"
            size="large"
            disabled={loading}
            startIcon={loading ? <CircularProgress size={20} /> : <LoginIcon />}
            sx={{ mt: 3 }}
          >
            {loading ? 'Logging in with DBSC...' : 'Login with DBSC'}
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

        <Typography variant="body2" color="text.secondary" sx={{ mt: 2, textAlign: 'center' }}>
          This login uses DBSC (Delegated Bound Session Cookies) protocol for enhanced security.
        </Typography>
      </Paper>
    </Container>
  );
}