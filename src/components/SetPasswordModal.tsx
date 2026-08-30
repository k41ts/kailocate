import { useState, useEffect } from 'react';
import InputField from './InputField';
import GradientButton from './GradientButton';
import Dialog, { DialogActions } from './Dialog';

interface SetPasswordModalProps {
  visible: boolean;
  /** The address the new password will sign in with; it cannot be chosen. */
  email: string;
  onCancel: () => void;
  onSubmit: (password: string) => Promise<void>;
}

export default function SetPasswordModal({
  visible,
  email,
  onCancel,
  onSubmit,
}: SetPasswordModalProps) {
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (visible) {
      setPassword('');
      setConfirm('');
      setError(null);
    }
  }, [visible]);

  const handleSubmit = async () => {
    if (password.length < 6) {
      setError('Password minimal 6 karakter');
      return;
    }
    if (password !== confirm) {
      setError('Konfirmasi password tidak cocok');
      return;
    }

    setSaving(true);
    setError(null);
    try {
      await onSubmit(password);
    } catch (err: any) {
      setError(err?.message || 'Gagal menyimpan password');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog
      visible={visible}
      title="Tambah Password"
      description={`Setelah ini kamu bisa masuk dengan ${email} dan password ini, selain lewat Google.`}
      onRequestClose={onCancel}
    >
      <InputField
        icon="lock-closed-outline"
        placeholder="Password baru"
        value={password}
        onChangeText={setPassword}
        isPassword
      />
      <InputField
        icon="lock-closed-outline"
        placeholder="Ulangi password"
        value={confirm}
        onChangeText={setConfirm}
        isPassword
        error={error ?? undefined}
      />
      <DialogActions cancelText="Batal" onCancel={onCancel} cancelDisabled={saving}>
        <GradientButton title="Simpan" onPress={handleSubmit} loading={saving} size="md" />
      </DialogActions>
    </Dialog>
  );
}
