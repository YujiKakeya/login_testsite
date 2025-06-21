import { Card, CardContent, Typography, Box } from '@mui/material';

interface AuthCardProps {
  icon: React.ReactElement;
  title: string;
  subtitle?: string;
  color?: 'primary' | 'secondary' | 'success' | 'warning' | 'error' | 'info';
}

/**
 * Reusable authentication method card component
 * Displays an icon, title, optional subtitle, and applies consistent styling
 */
export default function AuthCard({ 
  icon, 
  title, 
  subtitle,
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
        {subtitle && (
          <Typography variant="body2" color={`${color}.contrastText`} sx={{ mt: 1 }}>
            {subtitle}
          </Typography>
        )}
      </CardContent>
    </Card>
  );
}