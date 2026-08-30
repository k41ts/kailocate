import { useState, useEffect } from 'react';
import InputField from './InputField';
import GradientButton from './GradientButton';
import Dialog, { DialogActions } from './Dialog';

interface EditProfileModalProps {
  visible: boolean;
  /** Name the account currently carries; seeds the field each time it opens. */
  currentName: string;
  onCancel: () => void;
  onSubmit: (displayName: string) => Promise<void>;
}

export default function EditProfileModal({
  visible,
  currentName,
  onCancel,
  onSubmit,
}: EditProfileModalProps) {
  const [value, setValue] = useState(currentName);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (visible) {
      setValue(currentName);
      setError(null);
    }
  }, [visible, currentName]);

  const handleSubmit = async () => {
    const name = value.trim();
    if (name.length < 2) {
      setError('Nama minimal 2 karakter');
      return;
    }

    setSaving(true);
    setError(null);
    try {
      await onSubmit(name);
    } catch (err: any) {
      setError(err?.message || 'Gagal menyimpan nama');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog
      visible={visible}
      title="Ubah Nama"
      description="Nama ini yang dilihat temanmu saat mengirim permintaan pertemanan."
      onRequestClose={onCancel}
    >
      <InputField
        icon="person-outline"
        placeholder="Nama kamu"
        value={value}
        onChangeText={setValue}
        autoCapitalize="words"
        maxLength={30}
        error={error ?? undefined}
      />
      <DialogActions cancelText="Batal" onCancel={onCancel} cancelDisabled={saving}>
        <GradientButton title="Simpan" onPress={handleSubmit} loading={saving} size="md" />
      </DialogActions>
    </Dialog>
  );
}
