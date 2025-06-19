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
import { API_ENDPOINTS, ROUTES, LOCAL_STORAGE_KEYS } from '@/lib/constants';
import type { LoginFormData } from '@/lib/types';

export default function LoginPasswordPage() {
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
      () => fetch(API_ENDPOINTS.LOGIN, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData),
      }),
      {
        onSuccess: (data) => {
          // Store creation time for countdown display
          if (data.cookieCreationTime) {
            localStorage.setItem(LOCAL_STORAGE_KEYS.COOKIE_CREATION_TIME, data.cookieCreationTime.toString());
          } else {
            localStorage.setItem(LOCAL_STORAGE_KEYS.COOKIE_CREATION_TIME, Date.now().toString());
          }
        },
        redirectTo: ROUTES.HOME,
        redirectDelay: 500 // ブラウザがパスワード保存を認識するために少し遅延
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
            Login with Password
          </Typography>
          <Typography color="text.secondary">
            Login using your username and password
          </Typography>
        </Box>

        <Card sx={{ mb: 3, bgcolor: 'secondary.light' }}>
          <CardContent sx={{ textAlign: 'center' }}>
            <LoginIcon sx={{ fontSize: 40, color: 'secondary.contrastText', mb: 1 }} />
            <Typography variant="h6" color="secondary.contrastText">
              Traditional Authentication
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
            {loading ? 'Logging In...' : 'Login'}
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
      </Paper>
    </Container>
  );
}