import { Alert, Box } from '@mui/material';
import type { MessageAlertProps } from '@/lib/types';

export default function MessageAlert({ message, onClose }: MessageAlertProps) {
  if (!message) return null;

  return (
    <Box sx={{ mb: 3 }}>
      <Alert 
        severity={message.type} 
        onClose={onClose}
        sx={{ mb: 0 }}
      >
        {message.text}
      </Alert>
    </Box>
  );
}