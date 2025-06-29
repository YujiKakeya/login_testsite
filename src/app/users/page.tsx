'use client';

import { useEffect, useState } from 'react';
import { 
  Container, 
  Paper, 
  Typography, 
  Box, 
  Button,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Chip,
  CircularProgress,
  Alert,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions
} from '@mui/material';
import { ArrowBack, Person, VpnKey, Password, RestartAlt } from '@mui/icons-material';
import Link from 'next/link';
import Cookies from 'js-cookie';
import { MessageType } from '@/lib/types';

interface SessionInfo {
  sessionId: string;
  createdAt: number;
  expiresAt: number;
  isExpired: boolean;
}

interface UserInfo {
  id: string;
  hasPassword: boolean;
  hasPasskey: boolean;
  passkeyCount: number;
  sessions: SessionInfo[];
  hasActiveSessions: boolean;
}

export default function UsersPage() {
  const [users, setUsers] = useState<UserInfo[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [initDialogOpen, setInitDialogOpen] = useState(false);
  const [initLoading, setInitLoading] = useState(false);
  const [initMessage, setInitMessage] = useState<MessageType>(null);

  useEffect(() => {
    const fetchUsers = async () => {
      try {
        const response = await fetch('/api/users');
        
        if (response.ok) {
          const result = await response.json();
          setUsers(result.data.users);
        } else {
          setError('Failed to load users');
        }
      } catch {
        setError('Network error occurred');
      } finally {
        setLoading(false);
      }
    };

    fetchUsers();
    
    // Auto-refresh every second to show real-time session status
    const interval = setInterval(fetchUsers, 1000);
    
    return () => clearInterval(interval);
  }, []);

  const refreshUsers = async () => {
    setLoading(true);
    setError(null);
    
    try {
      const response = await fetch('/api/users');
      
      if (response.ok) {
        const result = await response.json();
        setUsers(result.data.users);
      } else {
        setError('Failed to load users');
      }
    } catch {
      setError('Network error occurred');
    } finally {
      setLoading(false);
    }
  };

  const handleInitializeStorage = async () => {
    setInitLoading(true);
    setInitMessage(null);

    try {
      const response = await fetch('/api/storage/initialize', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      const result = await response.json();

      if (response.ok) {
        setInitMessage({ type: 'success', text: 'Storage initialized successfully. All data has been reset.' });
        
        // Clear user session since storage was reset
        Cookies.remove('authorized_user');
        Cookies.remove('session_id');
        
        // Refresh the users list to show the reset state
        setTimeout(() => {
          setInitDialogOpen(false);
          refreshUsers();
        }, 2000);
      } else {
        setInitMessage({ type: 'error', text: result.error || 'Failed to initialize storage' });
      }
    } catch {
      setInitMessage({ type: 'error', text: 'Network error occurred' });
    } finally {
      setInitLoading(false);
    }
  };

  const openInitDialog = () => {
    setInitDialogOpen(true);
    setInitMessage(null);
  };

  const closeInitDialog = () => {
    setInitDialogOpen(false);
    setInitMessage(null);
  };

  if (loading) {
    return (
      <Container maxWidth="md" sx={{ py: 4 }}>
        <Paper elevation={3} sx={{ p: 4, textAlign: 'center' }}>
          <CircularProgress sx={{ mb: 2 }} />
          <Typography>Loading users...</Typography>
        </Paper>
      </Container>
    );
  }

  return (
    <Container maxWidth="md" sx={{ py: 4 }}>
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
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
            <Typography variant="h4" component="h1">
              Users List
            </Typography>
            <Box sx={{ display: 'flex', gap: 1 }}>
              <Button
                onClick={refreshUsers}
                variant="outlined"
                size="small"
              >
                Refresh
              </Button>
              <Button
                onClick={openInitDialog}
                variant="outlined"
                color="warning"
                size="small"
                startIcon={<RestartAlt />}
              >
                Initialize Storage
              </Button>
            </Box>
          </Box>
          <Typography color="text.secondary">
            List of all registered users and their authentication methods
          </Typography>
        </Box>

        {error && (
          <Alert severity="error" sx={{ mb: 3 }}>
            {error}
          </Alert>
        )}

        {users.length === 0 ? (
          <Box sx={{ textAlign: 'center', py: 4 }}>
            <Person sx={{ fontSize: 60, color: 'text.secondary', mb: 2 }} />
            <Typography variant="h6" color="text.secondary">
              No users registered yet
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
              Register users using the registration pages to see them here.
            </Typography>
          </Box>
        ) : (
          <TableContainer>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell><strong>User ID</strong></TableCell>
                  <TableCell><strong>Authentication Methods</strong></TableCell>
                  <TableCell><strong>Session Info</strong></TableCell>
                  <TableCell><strong>Details</strong></TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {users.map((user) => (
                  <TableRow key={user.id} hover>
                    <TableCell>
                      <Box sx={{ display: 'flex', alignItems: 'center' }}>
                        <Person sx={{ mr: 1, color: 'primary.main' }} />
                        <Typography variant="body1" fontWeight="medium">
                          {user.id}
                        </Typography>
                      </Box>
                    </TableCell>
                    <TableCell>
                      <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                        {user.hasPassword && (
                          <Chip
                            icon={<Password />}
                            label="Password"
                            color="primary"
                            variant="outlined"
                            size="small"
                          />
                        )}
                        {user.hasPasskey && (
                          <Chip
                            icon={<VpnKey />}
                            label="Passkey"
                            color="secondary"
                            variant="outlined"
                            size="small"
                          />
                        )}
                        {!user.hasPassword && !user.hasPasskey && (
                          <Chip
                            label="No Auth"
                            color="error"
                            variant="outlined"
                            size="small"
                          />
                        )}
                      </Box>
                    </TableCell>
                    <TableCell>
                      {user.sessions.length > 0 ? (
                        <Box>
                          {user.sessions.map((session, index) => (
                            <Box key={session.sessionId} sx={{ mb: index < user.sessions.length - 1 ? 1 : 0 }}>
                              <Typography variant="body2" sx={{ fontFamily: 'monospace', fontSize: '0.75rem' }}>
                                {session.sessionId.substring(0, 12)}...
                              </Typography>
                              <Typography variant="caption" color={session.isExpired ? 'error.main' : 'success.main'}>
                                {session.isExpired ? 'Expired' : 'Active'} • 
                                Expires: {new Date(session.expiresAt).toLocaleTimeString()}
                              </Typography>
                            </Box>
                          ))}
                        </Box>
                      ) : (
                        <Typography variant="body2" color="text.secondary">
                          No sessions
                        </Typography>
                      )}
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2" color="text.secondary">
                        {user.hasPasskey && `${user.passkeyCount} passkey${user.passkeyCount !== 1 ? 's' : ''}`}
                        {user.hasPassword && user.hasPasskey && ' • '}
                        {user.hasPassword && 'Password set'}
                        {!user.hasPassword && !user.hasPasskey && 'No authentication configured'}
                      </Typography>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        )}

        {/* Initialize Storage Dialog */}
        <Dialog
          open={initDialogOpen}
          onClose={closeInitDialog}
          maxWidth="sm"
          fullWidth
        >
          <DialogTitle sx={{ bgcolor: 'warning.main', color: 'warning.contrastText' }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <RestartAlt />
              Initialize Storage
            </Box>
          </DialogTitle>
          <DialogContent sx={{ pt: 3 }}>
            <Alert severity="warning" sx={{ mb: 3 }}>
              <Typography variant="body2">
                <strong>Warning:</strong> This will permanently delete all user data, sessions, and reset the storage to its initial state.
                This action cannot be undone.
              </Typography>
            </Alert>

            {initMessage && (
              <Alert severity={initMessage.type} sx={{ mb: 3 }}>
                {initMessage.text}
              </Alert>
            )}

            <Typography variant="body1" sx={{ mb: 2 }}>
              Are you sure you want to initialize the storage? This will:
            </Typography>
            
            <Box component="ul" sx={{ pl: 2, mb: 2 }}>
              <li>Delete all user accounts</li>
              <li>Clear all active sessions</li>
              <li>Reset WebAuthn challenges</li>
              <li>Clear DBSC tokens</li>
              <li>Restore only the default demo user</li>
            </Box>
          </DialogContent>
          <DialogActions sx={{ p: 3, gap: 1 }}>
            <Button
              onClick={closeInitDialog}
              disabled={initLoading}
              variant="outlined"
            >
              Cancel
            </Button>
            <Button
              onClick={handleInitializeStorage}
              disabled={initLoading}
              variant="contained"
              color="warning"
              startIcon={initLoading ? <CircularProgress size={20} /> : <RestartAlt />}
            >
              {initLoading ? 'Initializing...' : 'Initialize Storage'}
            </Button>
          </DialogActions>
        </Dialog>
      </Paper>
    </Container>
  );
}