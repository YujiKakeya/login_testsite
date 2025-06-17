'use client';

import React, { useEffect, useState } from 'react';
import { Container, Typography, Card, CardContent, CardActions, Button, Box } from '@mui/material';
import { Security, VpnKey, Login, Person, AdminPanelSettings, Group } from '@mui/icons-material';
import Link from 'next/link';
import Cookies from 'js-cookie';

export default function Home() {
  const [cookieStatus, setCookieStatus] = useState<string>('NA');
  const [sessionId, setSessionId] = useState<string>('NA');
  const [remainingSeconds, setRemainingSeconds] = useState<number | null>(null);

  useEffect(() => {
    const checkCookie = () => {
      const authorizedUser = Cookies.get('authorized_user');
      const sessionIdCookie = Cookies.get('session_id');
      
      setCookieStatus(authorizedUser ?? 'NA');
      setSessionId(sessionIdCookie ?? 'NA');
      console.log(`authorized_user cookie: ${authorizedUser ?? 'NA'}`);
      
      // Calculate remaining time from cookie expiration
      if (authorizedUser) {
        try {
          // Get all cookies to find expiration info
          const allCookies = document.cookie.split(';');
          const authCookieEntry = allCookies.find(c => c.trim().startsWith('authorized_user='));
          
          if (authCookieEntry) {
            // Since we can't directly read cookie expiration from client-side,
            // we'll estimate based on when the cookie was likely set (30 seconds ago)
            // This is an approximation - in a real app you'd store creation time
            const cookieCreationTime = localStorage.getItem('cookie_creation_time');
            if (cookieCreationTime) {
              const createdAt = parseInt(cookieCreationTime);
              const expiresAt = createdAt + 30000; // 30 seconds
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
              setRemainingSeconds(30);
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
  }, []);

  const menuItems: Array<{
    title: string;
    description: string;
    icon: React.ReactElement;
    href: string;
    color: 'primary' | 'secondary' | 'success' | 'warning';
    disabled?: boolean;
  }> = [
    {
      title: 'Register (ID/Password)',
      description: 'Create an account using traditional username and password',
      icon: <Person fontSize="large" />,
      href: '/register/password',
      color: 'primary' as const,
    },
    {
      title: 'Register (Passkeys)',
      description: 'Create an account using modern passkey authentication',
      icon: <VpnKey fontSize="large" />,
      href: '/register/passkeys',
      color: 'primary' as const,
    },
    {
      title: 'Login',
      description: 'Sign in with your existing credentials or passkeys',
      icon: <Login fontSize="large" />,
      href: '/login',
      color: 'secondary' as const,
    },
    {
      title: 'Login (DBSC)',
      description: 'Device-bound session credentials login',
      icon: <Security fontSize="large" />,
      href: '/login/dbsc',
      color: 'secondary' as const,
    },
    {
      title: 'User Page',
      description: 'Access your authenticated user dashboard',
      icon: <AdminPanelSettings fontSize="large" />,
      href: '/user',
      color: 'success' as const,
    },
    {
      title: 'Users List',
      description: 'View all registered users and their authentication methods',
      icon: <Group fontSize="large" />,
      href: '/users',
      color: 'warning' as const,
    },
  ];

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <Box sx={{ textAlign: 'center', mb: 4 }}>
        <Typography variant="h2" component="h1" gutterBottom>
          Login Test Site
        </Typography>
        <Typography variant="h5" color="text.secondary" gutterBottom>
          Authentication Demonstration Platform
        </Typography>
        <Box sx={{ mt: 3 }}>
          <Typography variant="h4" component="div" sx={{ 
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
          gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' },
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
              <Typography color="text.secondary">
                {item.description}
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
