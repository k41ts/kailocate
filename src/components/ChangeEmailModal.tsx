import { useState, useEffect } from 'react';
import InputField from './InputField';
import GradientButton from './GradientButton';
import Dialog, { DialogActions } from './Dialog';

interface ChangeEmailModalProps {
  visible: boolean;
  currentEmail: string;
  onCancel: () => void;
  onSubmit: (newEmail: string, currentPassword: string) => Promise<void>;
}

export default function ChangeEmailModal({
  visible,
  currentEmail,
  onCancel,
  onSubmit,
}: ChangeEmailModalProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (visible) {
      setEmail('');
      setPassword('');
      setError(null);
    }
  }, [visible]);

  const handleSubmit = async () => {
    const next = email.trim();
    if (!/\S+@\S+\.\S+/.test(next)) {
      setError('Format email tidak valid');
      return;
    }
    if (next.toLowerCase() === currentEmail.toLowerCase()) {
      setError('Email ini sama dengan yang sekarang');
      return;
    }
    if (!password) {
      setError('Masukkan password kamu saat ini');
      return;
    }

    setSaving(true);
    setError(null);
    try {
      await onSubmit(next, password);
    } catch (err: any) {
      setError(err?.message || 'Gagal mengganti email');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog
      visible={visible}
      title="Ganti Email"
      description={`Email sekarang: ${currentEmail}. Kami kirim tautan konfirmasi ke alamat baru — emailnya baru berganti setelah kamu buka tautan itu.`}
      onRequestClose={onCancel}
    >
      <InputField
        icon="mail-outline"
        placeholder="Email baru"
        value={email}
        onChangeText={setEmail}
        keyboardType="email-address"
        autoCapitalize="none"
      />
      <InputField
        icon="lock-closed-outline"
        placeholder="Password sekarang"
        value={password}
        onChangeText={setPassword}
        isPassword
        error={error ?? undefined}
      />
      <DialogActions cancelText="Batal" onCancel={onCancel} cancelDisabled={saving}>
        <GradientButton title="Kirim" onPress={handleSubmit} loading={saving} size="md" />
      </DialogActions>
    </Dialog>
  );
}
