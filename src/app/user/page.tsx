'use client';

import { useEffect, useState } from 'react';
import { 
  Container, 
  Paper, 
  Typography, 
  Box, 
  Button, 
  CircularProgress,
  Alert,
  Card,
  CardContent
} from '@mui/material';
import { ArrowBack, Person, Error } from '@mui/icons-material';
import Link from 'next/link';
import Cookies from 'js-cookie';

export default function UserPage() {
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<{ id: string } | null>(null);

  useEffect(() => {
    const checkAuth = () => {
      // Check client-side cookie - if it exists and hasn't expired, user is authenticated
      const cookieUser = Cookies.get('authorized_user');
      
      if (cookieUser) {
        setUser({ id: cookieUser });
      }
      
      setLoading(false);
    };

    checkAuth();
  }, []);

  const handleLogout = () => {
    Cookies.remove('authorized_user');
    setUser(null);
  };

  if (loading) {
    return (
      <Container maxWidth="sm" sx={{ py: 4 }}>
        <Paper elevation={3} sx={{ p: 4, textAlign: 'center' }}>
          <CircularProgress sx={{ mb: 2 }} />
          <Typography>Verifying authentication...</Typography>
        </Paper>
      </Container>
    );
  }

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
            User Page
          </Typography>
        </Box>

        {user ? (
          <Box>
            <Card sx={{ mb: 3, bgcolor: 'success.light' }}>
              <CardContent sx={{ textAlign: 'center' }}>
                <Person sx={{ fontSize: 60, color: 'success.contrastText', mb: 2 }} />
                <Typography variant="h5" color="success.contrastText">
                  Hello {user.id}.
                </Typography>
                <Typography variant="body2" color="success.contrastText" sx={{ mt: 1 }}>
                  You are successfully authenticated!
                </Typography>
              </CardContent>
            </Card>

            <Alert severity="info" sx={{ mb: 3 }}>
              <Typography variant="body2">
                <strong>Session Info:</strong> Your session will expire after 30 seconds of inactivity. 
                The authorized_user cookie is automatically managed for security.
              </Typography>
            </Alert>

            <Button
              variant="outlined"
              color="error"
              fullWidth
              onClick={handleLogout}
              sx={{ mt: 2 }}
            >
              Logout
            </Button>
          </Box>
        ) : (
          <Box>
            <Card sx={{ mb: 3, bgcolor: 'error.light' }}>
              <CardContent sx={{ textAlign: 'center' }}>
                <Error sx={{ fontSize: 60, color: 'error.contrastText', mb: 2 }} />
                <Typography variant="h5" color="error.contrastText">
                  Authentication Required
                </Typography>
                <Typography variant="body2" color="error.contrastText" sx={{ mt: 1 }}>
                  Please login to access this page
                </Typography>
              </CardContent>
            </Card>

            <Box sx={{ display: 'flex', gap: 2, flexDirection: 'column' }}>
              <Button
                component={Link}
                href="/login"
                variant="contained"
                fullWidth
              >
                Go to Login
              </Button>
              <Button
                component={Link}
                href="/register/password"
                variant="outlined"
                fullWidth
              >
                Register with Password
              </Button>
              <Button
                component={Link}
                href="/register/passkeys"
                variant="outlined"
                fullWidth
              >
                Register with Passkeys
              </Button>
            </Box>
          </Box>
        )}
      </Paper>
    </Container>
  );
}