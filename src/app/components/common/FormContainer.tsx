import { 
  Container, 
  Paper, 
  Typography, 
  Box, 
  Button 
} from '@mui/material';
import { ArrowBack } from '@mui/icons-material';
import Link from 'next/link';
import { ROUTES } from '@/lib/constants';
import type { FormContainerProps } from '@/lib/types';

export default function FormContainer({
  title,
  description,
  children,
  showBackButton = true,
  backHref = ROUTES.HOME
}: FormContainerProps) {
  return (
    <Container maxWidth="sm" sx={{ py: 4 }}>
      <Paper elevation={3} sx={{ p: 4 }}>
        <Box sx={{ mb: 3 }}>
          {showBackButton && (
            <Button
              component={Link}
              href={backHref}
              startIcon={<ArrowBack />}
              sx={{ mb: 2 }}
            >
              Back to Home
            </Button>
          )}
          <Typography variant="h4" component="h1" gutterBottom>
            {title}
          </Typography>
          {description && (
            <Typography color="text.secondary">
              {description}
            </Typography>
          )}
        </Box>
        
        {children}
      </Paper>
    </Container>
  );
}