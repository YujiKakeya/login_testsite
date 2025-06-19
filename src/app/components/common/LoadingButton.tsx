import { Button, CircularProgress } from '@mui/material';
import type { LoadingButtonProps } from '@/lib/types';

export default function LoadingButton({
  loading,
  disabled = false,
  onClick,
  children,
  variant = 'contained',
  color = 'primary',
  startIcon,
  size = 'large',
  fullWidth = true,
  ...props
}: LoadingButtonProps) {
  return (
    <Button
      onClick={onClick}
      variant={variant}
      color={color}
      size={size}
      fullWidth={fullWidth}
      disabled={loading || disabled}
      startIcon={loading ? <CircularProgress size={20} /> : startIcon}
      {...props}
    >
      {children}
    </Button>
  );
}