import { useState, useEffect } from 'react';
import { Text, StyleSheet } from 'react-native';
import { useTheme } from '../context/ThemeContext';
import { ThemeColors } from '../constants/colors';
import { FontSize, Spacing } from '../constants/theme';
import { FriendWithDetails } from '../types';
import InputField from './InputField';
import GradientButton from './GradientButton';
import Dialog, { DialogActions } from './Dialog';

interface RenameFriendModalProps {
  /** The friend being renamed; null keeps the modal closed. */
  friend: FriendWithDetails | null;
  onCancel: () => void;
  onSubmit: (nickname: string) => Promise<void>;
}

export default function RenameFriendModal({
  friend,
  onCancel,
  onSubmit,
}: RenameFriendModalProps) {
  const { colors } = useTheme();
  const styles = getStyles(colors);
  const [value, setValue] = useState('');
  const [saving, setSaving] = useState(false);

  // Seed the field each time a different friend is opened.
  useEffect(() => {
    if (friend) setValue(friend.nickname ?? '');
  }, [friend]);

  const handleSubmit = async () => {
    setSaving(true);
    try {
      await onSubmit(value);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog
      visible={friend !== null}
      title="Ubah Nama"
      description={
        'Nama panggilan hanya terlihat olehmu.' +
        (friend ? ` Nama asli: ${friend.displayName}.` : '')
      }
      onRequestClose={onCancel}
    >
      <InputField
        icon="person-outline"
        placeholder={friend?.displayName ?? 'Nama panggilan'}
        value={value}
        onChangeText={setValue}
        maxLength={30}
      />
      <Text style={styles.hint}>Kosongkan untuk memakai nama aslinya lagi.</Text>
      <DialogActions cancelText="Batal" onCancel={onCancel} cancelDisabled={saving}>
        <GradientButton title="Simpan" onPress={handleSubmit} loading={saving} size="md" />
      </DialogActions>
    </Dialog>
  );
}

function getStyles(colors: ThemeColors) {
  return StyleSheet.create({
    hint: {
      color: colors.textMuted,
      fontSize: FontSize.xs,
      marginTop: Spacing.xs,
    },
  });
}
