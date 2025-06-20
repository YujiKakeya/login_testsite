'use client';

import { useState } from 'react';
import { 
  Container, 
  Paper, 
  Typography, 
  Box, 
  Button, 
  TextField,
  CircularProgress,
  Alert,
  Card,
  CardContent
} from '@mui/material';
import { ArrowBack, Lock } from '@mui/icons-material';
import Link from 'next/link';
import { MessageType } from '@/lib/types';
import { demoConfig } from '@/lib/demo-config';

export default function ChangePasswordPage() {
  const [username, setUsername] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<MessageType>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!username) {
      setMessage({ type: 'error', text: 'Username is required' });
      return;
    }

    if (!currentPassword) {
      setMessage({ type: 'error', text: 'Current password is required' });
      return;
    }

    if (newPassword !== confirmPassword) {
      setMessage({ type: 'error', text: 'New passwords do not match' });
      return;
    }

    if (newPassword.length < 1) {
      setMessage({ type: 'error', text: 'New password is required' });
      return;
    }

    setSubmitting(true);
    setMessage(null);

    try {
      const response = await fetch('/api/change-password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          username,
          currentPassword,
          newPassword,
        }),
      });

      const data = await response.json();

      if (response.ok) {
        setMessage({ type: 'success', text: 'Password changed successfully!' });
        setUsername('');
        setCurrentPassword('');
        setNewPassword('');
        setConfirmPassword('');
      } else {
        setMessage({ type: 'error', text: data.error || 'Failed to change password' });
      }
    } catch {
      setMessage({ type: 'error', text: 'Network error occurred' });
    } finally {
      setSubmitting(false);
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
            Change Password
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Enter your username and current password to change your password
          </Typography>
        </Box>

        <Card sx={{ mb: 3, bgcolor: 'primary.light' }}>
          <CardContent sx={{ textAlign: 'center' }}>
            <Lock sx={{ fontSize: 40, color: 'primary.contrastText', mb: 1 }} />
            <Typography variant="h6" color="primary.contrastText">
              Update Your Password
            </Typography>
          </CardContent>
        </Card>

        {message && (
          <Alert severity={message.type} sx={{ mb: 3 }}>
            {message.text}
          </Alert>
        )}

        <Box component="form" onSubmit={handleSubmit} sx={{ mt: 2 }}>
          <TextField
            fullWidth
            label="Username"
            type="text"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            margin="normal"
            required
            disabled={submitting}
            placeholder={demoConfig.placeholders.userId}
          />
          <TextField
            fullWidth
            label="Current Password"
            type="password"
            autoComplete="current-password"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            margin="normal"
            required
            disabled={submitting}
            placeholder={demoConfig.placeholders.password}
          />
          <TextField
            fullWidth
            label="New Password"
            type="password"
            autoComplete="new-password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            margin="normal"
            required
            disabled={submitting}
            placeholder={demoConfig.placeholders.password}
          />
          <TextField
            fullWidth
            label="Confirm New Password"
            type="password"
            autoComplete="new-password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            margin="normal"
            required
            disabled={submitting}
            error={newPassword !== confirmPassword && confirmPassword.length > 0}
            helperText={
              newPassword !== confirmPassword && confirmPassword.length > 0
                ? 'Passwords do not match'
                : ''
            }
          />
          <Button
            type="submit"
            fullWidth
            variant="contained"
            sx={{ mt: 3, mb: 2 }}
            disabled={submitting || newPassword !== confirmPassword}
          >
            {submitting ? <CircularProgress size={24} /> : 'Change Password'}
          </Button>
        </Box>
      </Paper>
    </Container>
  );
}