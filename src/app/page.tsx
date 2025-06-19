'use client';

import React, { useEffect, useState } from 'react';
import { Container, Typography, Card, CardContent, CardActions, Button, Box } from '@mui/material';
import { Security, VpnKey, Login, Person, AdminPanelSettings, Group, Password, Bolt } from '@mui/icons-material';
import Link from 'next/link';
import Cookies from 'js-cookie';

export default function Home() {
  const [cookieStatus, setCookieStatus] = useState<string>('NA');
  const [sessionId, setSessionId] = useState<string>('NA');
  const [remainingSeconds, setRemainingSeconds] = useState<number | null>(null);
  const [sessionTimeoutMs, setSessionTimeoutMs] = useState<number>(30000);

  useEffect(() => {
    // Fetch session configuration on component mount
    fetch('/api/session-config')
      .then(res => res.json())
      .then(data => setSessionTimeoutMs(data.timeoutMs))
      .catch(() => setSessionTimeoutMs(30000)); // fallback to default
  }, []);

  useEffect(() => {
    const checkCookie = () => {
      const authorizedUser = Cookies.get('authorized_user');
      const sessionIdCookie = Cookies.get('session_id');
      
      setCookieStatus(authorizedUser ?? 'NA');
      setSessionId(sessionIdCookie ?? 'NA');
      
      // Calculate remaining time from cookie expiration
      if (authorizedUser) {
        try {
          // Get all cookies to find expiration info
          const allCookies = document.cookie.split(';');
          const authCookieEntry = allCookies.find(c => c.trim().startsWith('authorized_user='));
          
          if (authCookieEntry) {
            // Since we can't directly read cookie expiration from client-side,
            // we'll estimate based on when the cookie was likely set
            // This is an approximation - in a real app you'd store creation time
            const cookieCreationTime = localStorage.getItem('cookie_creation_time');
            if (cookieCreationTime) {
              const createdAt = parseInt(cookieCreationTime);
              const expiresAt = createdAt + sessionTimeoutMs;
              const remaining = Math.max(0, Math.floor((expiresAt - Date.now()) / 1000));
              setRemainingSeconds(remaining);
              
              // Clear if expired
              if (remaining <= 0) {
                localStorage.removeItem('cookie_creation_time');
              }
            } else {
              // If no creation time stored, estimate it was just created
              const now = Date.now();
              localStorage.setItem('cookie_creation_time', now.toString());
              setRemainingSeconds(Math.floor(sessionTimeoutMs / 1000));
            }
          }
        } catch {
          setRemainingSeconds(null);
        }
      } else {
        setRemainingSeconds(null);
        localStorage.removeItem('cookie_creation_time');
      }
    };

    checkCookie();
    const interval = setInterval(checkCookie, 1000);

    return () => clearInterval(interval);
  }, [sessionTimeoutMs]);

  const menuItems: Array<{
    title: string;
    icon: React.ReactElement;
    href: string;
    color: 'primary' | 'secondary' | 'success' | 'warning' | 'error' | 'info';
    disabled?: boolean;
  }> = [
    {
      title: 'Register with Password',
      icon: <Person fontSize="large" />,
      href: '/register/password',
      color: 'secondary' as const,
    },
    {
      title: 'Register with Passkey',
      icon: <VpnKey fontSize="large" />,
      href: '/register/passkey',
      color: 'secondary' as const,
    },
    {
      title: 'Login with Password',
      icon: <Login fontSize="large" />,
      href: '/login/password',
      color: 'primary' as const,
    },
    {
      title: 'Login with Passkey',
      icon: <VpnKey fontSize="large" />,
      href: '/login/passkey',
      color: 'primary' as const,
    },
    {
      title: 'Conditional UI Login',
      icon: <VpnKey fontSize="large" />,
      href: '/login/conditional',
      color: 'primary' as const,
    },
    {
      title: 'Immediate Login',
      icon: <Bolt fontSize="large" />,
      href: '/login/immediate',
      color: 'primary' as const,
    },
    {
      title: 'Login with Password (DBSC)',
      icon: <Security fontSize="large" />,
      href: '/login/password-dbsc',
      color: 'info' as const,
    },
    {
      title: 'Login with Passkey (DBSC)',
      icon: <Security fontSize="large" />,
      href: '/login/passkey-dbsc',
      color: 'info' as const,
    },
    {
      title: 'Immediate Login (DBSC)',
      icon: <Security fontSize="large" />,
      href: '/login/immediate-dbsc',
      color: 'info' as const,
    },
    {
      title: 'User Page',
      icon: <AdminPanelSettings fontSize="large" />,
      href: '/user',
      color: 'success' as const,
    },
    {
      title: 'Change Password',
      icon: <Password fontSize="large" />,
      href: '/change-password',
      color: 'warning' as const,
    },
    {
      title: 'Users List',
      icon: <Group fontSize="large" />,
      href: '/users',
      color: 'error' as const,
    },
  ];

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <Box sx={{ textAlign: 'center', mb: 4 }}>
        <Typography variant="h4" component="h1" gutterBottom>
          Login Website
        </Typography>
        <Box sx={{ mt: 3 }}>
          <Typography variant="h5" component="div" sx={{ 
            mb: 1,
            fontWeight: 'bold',
            color: cookieStatus !== 'NA' ? 'success.main' : 'text.secondary'
          }}>
            User ID: {cookieStatus}
          </Typography>
          <Typography variant="h5" component="div" sx={{ 
            mb: 1,
            fontWeight: 'medium',
            color: sessionId !== 'NA' ? 'info.main' : 'text.secondary'
          }}>
            Session ID: {sessionId}
          </Typography>
          {remainingSeconds !== null && (
            <Typography variant="h5" component="div" sx={{ 
              color: remainingSeconds > 10 ? 'warning.main' : 'error.main',
              fontWeight: 'medium'
            }}>
              Expires in: {remainingSeconds} seconds
            </Typography>
          )}
        </Box>
      </Box>

      <Box 
        sx={{ 
          display: 'grid', 
          gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', md: '1fr 1fr 1fr' },
          gap: 3 
        }}
      >
        {menuItems.map((item) => (
          <Card 
            key={item.title}
            sx={{ 
              display: 'flex', 
              flexDirection: 'column',
              opacity: item.disabled ? 0.6 : 1,
              transition: 'transform 0.2s ease-in-out, box-shadow 0.2s ease-in-out',
              '&:hover': {
                transform: item.disabled ? 'none' : 'translateY(-4px)',
                boxShadow: item.disabled ? 'none' : 4,
              },
            }}
          >
            <CardContent sx={{ flexGrow: 1, textAlign: 'center' }}>
              <Box sx={{ mb: 2, color: `${item.color}.main` }}>
                {item.icon}
              </Box>
              <Typography variant="h6" component="h2" gutterBottom>
                {item.title}
              </Typography>
            </CardContent>
            <CardActions sx={{ justifyContent: 'center', pb: 2 }}>
              <Button
                component={Link}
                href={item.href}
                variant="contained"
                color={item.color}
                disabled={item.disabled}
                sx={{ minWidth: 120 }}
              >
                {item.disabled ? 'Coming Soon' : 'Access'}
              </Button>
            </CardActions>
          </Card>
        ))}
      </Box>
    </Container>
  );
}
