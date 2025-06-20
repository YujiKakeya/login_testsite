'use client';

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
import { ArrowBack, PersonAdd } from '@mui/icons-material';
import Link from 'next/link';
import { useFormState, useApiSubmission, validateForm, validators } from '@/lib/form-utils';
import { API_ENDPOINTS, ROUTES, SUCCESS_MESSAGES } from '@/lib/constants';
import { AuthCard } from '@/app/components/common';
import { demoConfig } from '@/lib/demo-config';
import type { RegistrationFormData } from '@/lib/types';

export default function RegisterPassword() {
  const { formData, handleInputChange } = useFormState<RegistrationFormData>({
    id: '',
    password: '',
  });
  
  const { loading, message, submitApi } = useApiSubmission();

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    
    // Validate form data
    const validationError = validateForm(formData, {
      id: [validators.required, (value) => validators.minLength(value, 3, 'User ID')],
      password: [validators.required, validators.password]
    });

    if (validationError) {
      return;
    }

    await submitApi(
      () => fetch(API_ENDPOINTS.REGISTER, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          ...formData,
          type: 'password',
        }),
      }),
      {
        successMessage: SUCCESS_MESSAGES.REGISTRATION_SUCCESS,
        redirectTo: ROUTES.HOME,
        redirectDelay: 1500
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
            Register with ID/Password
          </Typography>
          <Typography color="text.secondary">
            Create a new account using traditional username and password
          </Typography>
        </Box>

        <AuthCard 
          icon={<PersonAdd sx={{ fontSize: 40 }} />}
          title="Create New Account"
          color="primary"
        />

        {message && (
          <Alert severity={message.type} sx={{ mb: 3 }}>
            {message.text}
          </Alert>
        )}

        <Box component="form" onSubmit={handleSubmit}>
          <TextField
            fullWidth
            label="User ID"
            value={formData.id}
            onChange={handleInputChange('id')}
            margin="normal"
            required
            disabled={loading}
            placeholder={demoConfig.placeholders.userId}
          />
          <TextField
            fullWidth
            label="Password"
            type="password"
            autoComplete="new-password"
            value={formData.password}
            onChange={handleInputChange('password')}
            margin="normal"
            required
            disabled={loading}
            placeholder={demoConfig.placeholders.password}
          />
          <Button
            type="submit"
            fullWidth
            variant="contained"
            size="large"
            disabled={loading}
            sx={{ mt: 3 }}
          >
            {loading ? <CircularProgress size={24} /> : 'Register'}
          </Button>
        </Box>
      </Paper>
    </Container>
  );
}