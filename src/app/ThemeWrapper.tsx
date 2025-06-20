'use client';

import React, { useState, useEffect } from 'react';
import { ThemeProvider } from '@mui/material/styles';
import { CssBaseline, Box, Typography } from '@mui/material';
import { ThemeContextProvider, useTheme } from './contexts/ThemeContext';
import { getTheme } from './theme';
import ThemeToggle from './components/ThemeToggle';

const ThemeContent: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { mode } = useTheme();
  const theme = getTheme(mode);
  const [elapsedTime, setElapsedTime] = useState(0);
  const [startTime] = useState(Date.now());

  useEffect(() => {
    const interval = setInterval(() => {
      setElapsedTime(Math.floor((Date.now() - startTime) / 1000));
    }, 1000);

    return () => clearInterval(interval);
  }, [startTime]);

  const formatTime = (seconds: number) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    
    if (hours > 0) {
      return `${hours}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    }
    return `${minutes}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <Box sx={{ position: 'relative', minHeight: '100vh' }}>
        <Box sx={{ 
          position: 'fixed', 
          top: 16, 
          right: 16, 
          zIndex: 1000,
          display: 'flex',
          alignItems: 'center',
          gap: 2,
          bgcolor: 'background.paper',
          borderRadius: 1,
          px: 2,
          py: 1,
          boxShadow: 1
        }}>
          <Typography 
            variant="body2" 
            sx={{ 
              fontFamily: 'monospace',
              color: 'text.secondary',
              minWidth: '60px'
            }}
          >
            {formatTime(elapsedTime)}
          </Typography>
          <ThemeToggle />
        </Box>
        {children}
      </Box>
    </ThemeProvider>
  );
};

export const ThemeWrapper: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  return (
    <ThemeContextProvider>
      <ThemeContent>{children}</ThemeContent>
    </ThemeContextProvider>
  );
};