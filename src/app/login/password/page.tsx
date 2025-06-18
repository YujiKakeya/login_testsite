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
import { ArrowBack, Login as LoginIcon } from '@mui/icons-material';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

export default function LoginPasswordPage() {
  const [formData, setFormData] = useState({
    id: '',
    password: '',
  });
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const router = useRouter();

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
      const response = await fetch('/api/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData),
      });

      const result = await response.json();

      if (response.ok) {
        // Store creation time for countdown display
        localStorage.setItem('cookie_creation_time', Date.now().toString());
        
        setMessage({ type: 'success', text: 'Login successful! Redirecting...' });
        
        // ブラウザがパスワード保存を認識するために少し遅延させる
        setTimeout(() => {
          router.push('/');
        }, 500);
      } else {
        setMessage({ type: 'error', text: result.error || 'Login failed' });
      }
    } catch {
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
            Login with Password
          </Typography>
          <Typography color="text.secondary">
            Sign in using your username and password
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
            {loading ? 'Signing In...' : 'Sign In'}
          </Button>
        </Box>

        <Box sx={{ mt: 3, textAlign: 'center' }}>
          <Typography variant="body2" color="text.secondary">
            Don&apos;t have an account?{' '}
            <Link href="/register/password" style={{ textDecoration: 'none' }}>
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