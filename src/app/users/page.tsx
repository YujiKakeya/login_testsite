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
  Alert
} from '@mui/material';
import { ArrowBack, Person, VpnKey, Password } from '@mui/icons-material';
import Link from 'next/link';

interface SessionInfo {
  sessionId: string;
  createdAt: number;
  expiresAt: number;
  isExpired: boolean;
}

interface UserInfo {
  id: string;
  hasPassword: boolean;
  hasPasskeys: boolean;
  passkeyCount: number;
  sessions: SessionInfo[];
  hasActiveSessions: boolean;
}

export default function UsersPage() {
  const [users, setUsers] = useState<UserInfo[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchUsers = async () => {
      try {
        const response = await fetch('/api/users');
        
        if (response.ok) {
          const result = await response.json();
          setUsers(result.users);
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
        setUsers(result.users);
      } else {
        setError('Failed to load users');
      }
    } catch {
      setError('Network error occurred');
    } finally {
      setLoading(false);
    }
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
              Registered Users
            </Typography>
            <Button
              onClick={refreshUsers}
              variant="outlined"
              size="small"
            >
              Refresh
            </Button>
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
                        {user.hasPasskeys && (
                          <Chip
                            icon={<VpnKey />}
                            label="Passkeys"
                            color="secondary"
                            variant="outlined"
                            size="small"
                          />
                        )}
                        {!user.hasPassword && !user.hasPasskeys && (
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
                        {user.hasPasskeys && `${user.passkeyCount} passkey${user.passkeyCount !== 1 ? 's' : ''}`}
                        {user.hasPassword && user.hasPasskeys && ' • '}
                        {user.hasPassword && 'Password set'}
                        {!user.hasPassword && !user.hasPasskeys && 'No authentication configured'}
                      </Typography>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        )}

        <Box sx={{ mt: 3, p: 2, bgcolor: 'info.light', borderRadius: 1 }}>
          <Typography variant="body2" color="info.contrastText">
            <strong>Note:</strong> This list shows all users stored in memory. 
            Data will be lost when the server restarts.
          </Typography>
        </Box>
      </Paper>
    </Container>
  );
}