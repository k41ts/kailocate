import { useTheme } from '../context/ThemeContext';
import Dialog, { DialogAction } from './Dialog';
import GradientButton from './GradientButton';

export type AlertTone = 'success' | 'error';

interface AlertModalProps {
  visible: boolean;
  title: string;
  message: string;
  tone: AlertTone;
  onClose: () => void;
  closeText?: string;
}

/** A dialog that only reports an outcome, so it has one button and no cancel. */
export default function AlertModal({
  visible,
  title,
  message,
  tone,
  onClose,
  closeText = 'Tutup',
}: AlertModalProps) {
  const { colors } = useTheme();

  return (
    <Dialog
      visible={visible}
      title={title}
      description={message}
      icon={tone === 'success' ? 'checkmark-circle' : 'close-circle'}
      iconColor={tone === 'success' ? colors.success : colors.error}
      onRequestClose={onClose}
    >
      <DialogAction>
        <GradientButton
          title={closeText}
          onPress={onClose}
          size="md"
          tone={tone === 'error' ? 'destructive' : 'primary'}
        />
      </DialogAction>
    </Dialog>
  );
}
