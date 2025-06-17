'use client';

import React from 'react';
import { ThemeProvider } from '@mui/material/styles';
import { CssBaseline, Box } from '@mui/material';
import { ThemeContextProvider, useTheme } from './contexts/ThemeContext';
import { getTheme } from './theme';
import ThemeToggle from './components/ThemeToggle';

const ThemeContent: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { mode } = useTheme();
  const theme = getTheme(mode);

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <Box sx={{ position: 'relative', minHeight: '100vh' }}>
        <Box sx={{ position: 'fixed', top: 16, right: 16, zIndex: 1000 }}>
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