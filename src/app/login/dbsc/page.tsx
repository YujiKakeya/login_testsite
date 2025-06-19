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
import { ArrowBack, Login as LoginIcon } from '@mui/icons-material';
import Link from 'next/link';
import { MessageType } from '@/lib/types';
export default function DBSCLoginPage() {
  const [formData, setFormData] = useState({
    id: '',
    password: '',
  });
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<MessageType>(null);

  const handleInputChange = (field: string) => (event: React.ChangeEvent<HTMLInputElement>) => {
    setFormData(prev => ({
      ...prev,
      [field]: event.target.value,
    }));
  };

  const handlePasswordLogin = async (event: React.FormEvent) => {
    event.preventDefault();
    
    if (!formData.id.trim() || !formData.password.trim()) {
      setMessage({ type: 'error', text: 'Please enter both ID and password' });
      return;
    }

    setLoading(true);
    setMessage(null);

    try {
      // Create form data for DBSC login
      const form = new FormData();
      form.append('id', formData.id);
      form.append('password', formData.password);

      const response = await fetch('/api/dbsc', {
        method: 'POST',
        body: form,
      });

      if (response.ok) {
        // DBSC will handle the redirect with Sec-Session-Registration header
        // The browser will automatically handle the DBSC protocol
        setMessage({ type: 'success', text: 'DBSC login initiated...' });
        
        // The browser should handle the redirect, but we can also redirect manually
        setTimeout(() => {
          window.location.href = '/';
        }, 1000);
      } else {
        const result = await response.json();
        setMessage({ type: 'error', text: result.error || 'DBSC login failed' });
      }
    } catch (error) {
      console.error('DBSC login error:', error);
      setMessage({ type: 'error', text: 'Network error occurred' });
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
            Login with DBSC
          </Typography>
          <Typography color="text.secondary">
            Login with your existing credentials or passkey
          </Typography>
        </Box>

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

        <Typography variant="body2" color="text.secondary" sx={{ mt: 2, textAlign: 'center' }}>
          This login uses DBSC (Delegated Bound Session Cookies) protocol for enhanced security.
        </Typography>
      </Paper>
    </Container>
  );
}