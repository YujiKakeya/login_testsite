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
  CardContent,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Divider,
  List,
  ListItem,
  ListItemText,
  ListItemIcon,
  Chip
} from '@mui/material';
import { ArrowBack, Person, Error, DeleteForever, VpnKey, RestartAlt } from '@mui/icons-material';
import Link from 'next/link';
import Cookies from 'js-cookie';
import { signalUnknownCredentials } from '@/lib/webauthn-utils';
import { MessageType } from '@/lib/types';

export default function UserPage() {
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<{ id: string } | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [deleteMessage, setDeleteMessage] = useState<MessageType>(null);
  const [deletedCredentials, setDeletedCredentials] = useState<string[]>([]);
  const [initDialogOpen, setInitDialogOpen] = useState(false);
  const [initLoading, setInitLoading] = useState(false);
  const [initMessage, setInitMessage] = useState<MessageType>(null);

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
    Cookies.remove('session_id');
    setUser(null);
  };

  const handleDeleteAccount = async () => {
    if (!user) return;

    setDeleteLoading(true);
    setDeleteMessage(null);

    try {
      const response = await fetch('/api/user/delete', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include', // Include cookies for session
      });

      const result = await response.json();

      if (response.ok) {
        // Store deleted credential IDs from response
        if (result.credentialIds && result.credentialIds.length > 0 && result.rpId) {
          await signalUnknownCredentials(result.credentialIds, result.rpId);
          setDeletedCredentials(result.credentialIds);
          setDeleteMessage({
            type: 'success',
            text: `Account deleted successfully. ${result.deletedCredentialCount} passkey(s) were also deleted. You will be logged out.`
          });
        } else {
          setDeleteMessage({ type: 'success', text: 'Account deleted successfully. You will be logged out.' });
        }

        // Clear all client-side data
        Cookies.remove('authorized_user');
        Cookies.remove('session_id');

        // Close dialog and redirect after a delay
        setTimeout(() => {
          setDeleteDialogOpen(false);
          setUser(null);
        }, 3000); // Extended delay to show credential IDs
      } else {
        setDeleteMessage({ type: 'error', text: result.error || 'Failed to delete account' });
      }
    } catch {
      setDeleteMessage({ type: 'error', text: 'Network error occurred' });
    } finally {
      setDeleteLoading(false);
    }
  };

  const openDeleteDialog = () => {
    setDeleteDialogOpen(true);
    setDeleteMessage(null);
    setDeletedCredentials([]);
  };

  const closeDeleteDialog = () => {
    setDeleteDialogOpen(false);
    setDeleteMessage(null);
    setDeletedCredentials([]);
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
        
        // Close dialog and logout after a delay
        setTimeout(() => {
          setInitDialogOpen(false);
          setUser(null);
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

            <Box sx={{ display: 'flex', gap: 2, mt: 2 }}>
              <Button
                variant="outlined"
                color="primary"
                fullWidth
                onClick={handleLogout}
              >
                Logout
              </Button>
            </Box>

            <Divider sx={{ my: 3 }} />

            <Alert severity="warning" sx={{ mb: 2 }}>
              <Typography variant="body2">
                <strong>Danger Zone:</strong> This action cannot be undone.
              </Typography>
            </Alert>

            <Box sx={{ display: 'flex', gap: 2, flexDirection: 'column' }}>
              <Button
                variant="outlined"
                color="warning"
                fullWidth
                startIcon={<RestartAlt />}
                onClick={openInitDialog}
              >
                Initialize Storage
              </Button>
              <Button
                variant="contained"
                color="error"
                fullWidth
                startIcon={<DeleteForever />}
                onClick={openDeleteDialog}
              >
                Delete Account
              </Button>
            </Box>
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
                href="/register/passkey"
                variant="outlined"
                fullWidth
              >
                Register with Passkey
              </Button>
            </Box>
          </Box>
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

        {/* Delete Account Dialog */}
        <Dialog
          open={deleteDialogOpen}
          onClose={closeDeleteDialog}
          maxWidth="sm"
          fullWidth
        >
          <DialogTitle sx={{ bgcolor: 'error.main', color: 'error.contrastText' }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <DeleteForever />
              Delete Account
            </Box>
          </DialogTitle>
          <DialogContent sx={{ pt: 3 }}>
            <Alert severity="error" sx={{ mb: 3 }}>
              <Typography variant="body2">
                <strong>Warning:</strong> This action is permanent and cannot be undone.
                All your data will be permanently deleted.
              </Typography>
            </Alert>

            {deleteMessage && (
              <Alert severity={deleteMessage.type} sx={{ mb: 3 }}>
                {deleteMessage.text}
              </Alert>
            )}

            {/* Show deleted credential IDs after successful deletion */}
            {deletedCredentials.length > 0 && (
              <Box sx={{ mb: 3 }}>
                <Typography variant="h6" sx={{ mb: 2, display: 'flex', alignItems: 'center', gap: 1 }}>
                  <VpnKey />
                  Deleted Passkey
                </Typography>

                <Alert severity="success" sx={{ mb: 2 }}>
                  <Typography variant="body2">
                    The following <strong>{deletedCredentials.length}</strong> passkey credential(s) were permanently deleted:
                  </Typography>
                </Alert>

                <List dense sx={{ bgcolor: 'grey.50', borderRadius: 1, maxHeight: 200, overflow: 'auto' }}>
                  {deletedCredentials.map((credId, index) => (
                    <ListItem key={index}>
                      <ListItemIcon>
                        <VpnKey fontSize="small" />
                      </ListItemIcon>
                      <ListItemText
                        primary={
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                            <Chip
                              label={`Passkey ${index + 1}`}
                              size="small"
                              color="success"
                              variant="outlined"
                            />
                            <Typography
                              variant="body2"
                              sx={{
                                fontFamily: 'monospace',
                                fontSize: '0.75rem',
                                wordBreak: 'break-all'
                              }}
                            >
                              {credId}
                            </Typography>
                          </Box>
                        }
                      />
                    </ListItem>
                  ))}
                </List>

                <Divider sx={{ my: 2 }} />
              </Box>
            )}

            <Typography variant="body1" sx={{ mb: 2 }}>
              Are you sure you want to permanently delete your account? This action cannot be undone.
            </Typography>
          </DialogContent>
          <DialogActions sx={{ p: 3, gap: 1 }}>
            <Button
              onClick={closeDeleteDialog}
              disabled={deleteLoading}
              variant="outlined"
            >
              Cancel
            </Button>
            <Button
              onClick={handleDeleteAccount}
              disabled={deleteLoading}
              variant="contained"
              color="error"
              startIcon={deleteLoading ? <CircularProgress size={20} /> : <DeleteForever />}
            >
              {deleteLoading ? 'Deleting...' : 'Delete Account'}
            </Button>
          </DialogActions>
        </Dialog>
      </Paper>
    </Container>
  );
}