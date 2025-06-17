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
  Tabs,
  Tab
} from '@mui/material';
import { ArrowBack, Login as LoginIcon, Fingerprint } from '@mui/icons-material';
import Link from 'next/link';
import { startAuthentication } from '@simplewebauthn/browser';
import Cookies from 'js-cookie';
import { useRouter } from 'next/navigation';

interface TabPanelProps {
  children?: React.ReactNode;
  index: number;
  value: number;
}

function TabPanel(props: TabPanelProps) {
  const { children, value, index, ...other } = props;

  return (
    <div
      role="tabpanel"
      hidden={value !== index}
      id={`login-tabpanel-${index}`}
      aria-labelledby={`login-tab-${index}`}
      {...other}
    >
      {value === index && <Box sx={{ pt: 3 }}>{children}</Box>}
    </div>
  );
}

export default function LoginPage() {
  const [tabValue, setTabValue] = useState(0);
  const [formData, setFormData] = useState({
    id: '',
    password: '',
  });
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const router = useRouter();

  const handleTabChange = (event: React.SyntheticEvent, newValue: number) => {
    setTabValue(newValue);
    setMessage(null);
  };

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
        // Set cookie with 30-second expiration
        const expires = new Date();
        expires.setSeconds(expires.getSeconds() + 30);
        Cookies.set('authorized_user', formData.id, { expires });
        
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

  const handlePasskeyLogin = async () => {
    if (!formData.id.trim()) {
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
        body: JSON.stringify({ userId: formData.id }),
      });

      if (!optionsResponse.ok) {
        const error = await optionsResponse.json();
        if (optionsResponse.status === 404) {
          setMessage({ type: 'error', text: 'User not found. Please check your User ID.' });
          return;
        } else if (optionsResponse.status === 400 && error.error.includes('No passkeys')) {
          setMessage({ type: 'error', text: 'No passkeys registered for this user. Please register a passkey first.' });
          return;
        }
        throw new Error(error.error || 'Failed to get authentication options');
      }

      const options = await optionsResponse.json();

      // Step 2: Start WebAuthn authentication
      const authResp = await startAuthentication(options);

      // Step 3: Verify authentication with server
      const verificationResponse = await fetch('/api/webauthn/authenticate/verify', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          authenticationResponse: authResp,
        }),
      });

      const verificationResult = await verificationResponse.json();

      if (verificationResponse.ok && verificationResult.verified) {
        // Set cookie with 30-second expiration
        const expires = new Date();
        expires.setSeconds(expires.getSeconds() + 30);
        Cookies.set('authorized_user', verificationResult.userId, { expires });
        
        // Store creation time for countdown display
        localStorage.setItem('cookie_creation_time', Date.now().toString());
        
        setMessage({ type: 'success', text: 'Passkey login successful! Redirecting...' });
        router.push('/');
      } else {
        setMessage({ type: 'error', text: verificationResult.error || 'Authentication verification failed' });
      }
    } catch (error: unknown) {
      console.error('Authentication error:', error);
      const err = error as { name?: string; message?: string };
      if (err.name === 'NotAllowedError') {
        setMessage({ type: 'error', text: 'Authentication was cancelled or not allowed' });
      } else if (err.name === 'NotSupportedError') {
        setMessage({ type: 'error', text: 'Passkeys are not supported on this device/browser' });
      } else {
        setMessage({ type: 'error', text: err.message || 'Authentication failed' });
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
            Login
          </Typography>
          <Typography color="text.secondary">
            Sign in with your existing credentials or passkeys
          </Typography>
        </Box>

        {message && (
          <Alert severity={message.type} sx={{ mb: 3 }}>
            {message.text}
          </Alert>
        )}

        <Box sx={{ borderBottom: 1, borderColor: 'divider' }}>
          <Tabs value={tabValue} onChange={handleTabChange} aria-label="login tabs">
            <Tab label="ID/Password" id="login-tab-0" aria-controls="login-tabpanel-0" />
            <Tab label="Passkey" id="login-tab-1" aria-controls="login-tabpanel-1" />
          </Tabs>
        </Box>

        <TabPanel value={tabValue} index={0}>
          <Box 
            component="form" 
            onSubmit={handlePasswordLogin} 
            autoComplete="on"
            action="/api/login"
            method="post"
          >
            <TextField
              fullWidth
              label="User ID"
              name="username"
              id="username"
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
              name="password"
              id="current-password"
              type="password"
              value={formData.password}
              onChange={handleInputChange('password')}
              margin="normal"
              required
              disabled={loading}
              autoComplete="current-password"
            />
            {/* ブラウザの自動保存機能のための隠しsubmitボタン */}
            <input type="submit" style={{ display: 'none' }} />
            
            <Button
              type="submit"
              fullWidth
              variant="contained"
              size="large"
              disabled={loading}
              startIcon={loading ? <CircularProgress size={20} /> : <LoginIcon />}
              sx={{ mt: 3 }}
            >
              {loading ? 'Logging in...' : 'Login'}
            </Button>
          </Box>
        </TabPanel>

        <TabPanel value={tabValue} index={1}>
          <Box>
            <Typography variant="body1" color="text.secondary" sx={{ mb: 3, textAlign: 'center' }}>
              Enter your User ID and use your registered passkey to login securely
            </Typography>
            <TextField
              fullWidth
              label="User ID"
              name="passkey-username"
              value={formData.id}
              onChange={handleInputChange('id')}
              margin="normal"
              required
              disabled={loading}
              autoComplete="username webauthn"
              sx={{ mb: 2 }}
            />
            <Button
              fullWidth
              variant="contained"
              size="large"
              disabled={loading || !formData.id.trim()}
              startIcon={loading ? <CircularProgress size={20} /> : <Fingerprint />}
              onClick={handlePasskeyLogin}
              sx={{ mt: 2 }}
            >
              {loading ? 'Authenticating...' : 'Use Passkey'}
            </Button>
          </Box>
        </TabPanel>
      </Paper>
    </Container>
  );
}