import { Card, CardContent, Typography, Box } from '@mui/material';

interface AuthCardProps {
  icon: React.ReactElement;
  title: string;
  color?: 'primary' | 'secondary' | 'success' | 'warning' | 'error' | 'info';
}

/**
 * Reusable authentication method card component
 * Displays an icon, title, and applies consistent styling
 */
export default function AuthCard({ 
  icon, 
  title, 
  color = 'secondary' 
}: AuthCardProps) {
  return (
    <Card sx={{ mb: 3, bgcolor: `${color}.light` }}>
      <CardContent sx={{ textAlign: 'center' }}>
        <Box sx={{ color: `${color}.contrastText`, mb: 1 }}>
          {icon}
        </Box>
        <Typography variant="h6" color={`${color}.contrastText`}>
          {title}
        </Typography>
      </CardContent>
    </Card>
  );
}