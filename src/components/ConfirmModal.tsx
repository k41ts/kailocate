import { useTheme } from '../context/ThemeContext';
import Dialog, { DialogActions } from './Dialog';
import GradientButton from './GradientButton';

interface ConfirmModalProps {
  visible: boolean;
  title: string;
  description: string;
  confirmText?: string;
  cancelText?: string;
  onConfirm: () => void;
  onCancel: () => void;
  isLoading?: boolean;
  isDestructive?: boolean;
}

export default function ConfirmModal({
  visible,
  title,
  description,
  confirmText = 'Ya',
  cancelText = 'Batal',
  onConfirm,
  onCancel,
  isLoading = false,
  isDestructive = false,
}: ConfirmModalProps) {
  const { colors } = useTheme();
  const accent = isDestructive ? colors.error : colors.primary;

  return (
    <Dialog
      visible={visible}
      title={title}
      description={description}
      icon={isDestructive ? 'warning-outline' : 'help-circle-outline'}
      iconColor={accent}
      onRequestClose={onCancel}
    >
      <DialogActions
        cancelText={cancelText}
        onCancel={onCancel}
        cancelDisabled={isLoading}
      >
        <GradientButton
          title={confirmText}
          onPress={onConfirm}
          loading={isLoading}
          size="md"
          tone={isDestructive ? 'destructive' : 'primary'}
        />
      </DialogActions>
    </Dialog>
  );
}
