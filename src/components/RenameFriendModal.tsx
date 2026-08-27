import { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Modal } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '../context/ThemeContext';
import { ThemeColors } from '../constants/colors';
import { BorderRadius, FontSize, Spacing } from '../constants/theme';
import { FriendWithDetails } from '../types';
import InputField from './InputField';
import GradientButton from './GradientButton';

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
    <Modal transparent visible={friend !== null} animationType="fade">
      <View style={styles.overlay}>
        <LinearGradient colors={colors.gradientOverlay} style={StyleSheet.absoluteFill} />
        <LinearGradient
          colors={colors.gradientSurface}
          style={styles.dialog}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
        >
          <Text style={styles.title}>Ubah Nama</Text>
          <Text style={styles.message}>
            Nama panggilan hanya terlihat olehmu.
            {friend ? ` Nama asli: ${friend.displayName}.` : ''}
          </Text>
          <InputField
            icon="person-outline"
            placeholder={friend?.displayName ?? 'Nama panggilan'}
            value={value}
            onChangeText={setValue}
            maxLength={30}
          />
          <Text style={styles.hint}>Kosongkan untuk memakai nama aslinya lagi.</Text>
          <View style={styles.actions}>
            <TouchableOpacity style={styles.cancelButton} onPress={onCancel}>
              <Text style={styles.cancelText}>Batal</Text>
            </TouchableOpacity>
            <GradientButton
              title="Simpan"
              onPress={handleSubmit}
              loading={saving}
              size="md"
              style={styles.saveButton}
            />
          </View>
        </LinearGradient>
      </View>
    </Modal>
  );
}

function getStyles(colors: ThemeColors) {
  return StyleSheet.create({
    overlay: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      paddingHorizontal: Spacing.xl,
    },
    dialog: {
      width: '100%',
      borderRadius: 28,
      padding: Spacing.xl,
      borderWidth: 1,
      borderColor: colors.glassBorder,
      borderTopColor: colors.glassBorderTop,
    },
    title: {
      color: colors.text,
      fontSize: FontSize.xl,
      fontWeight: '700',
      marginBottom: Spacing.xs,
    },
    message: {
      color: colors.textSecondary,
      fontSize: FontSize.sm,
      lineHeight: 20,
      marginBottom: Spacing.md,
    },
    hint: {
      color: colors.textMuted,
      fontSize: FontSize.xs,
      marginTop: Spacing.xs,
    },
    actions: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.sm,
      marginTop: Spacing.lg,
    },
    cancelButton: {
      flex: 1,
      paddingVertical: Spacing.md,
      borderRadius: BorderRadius.lg,
      alignItems: 'center',
      borderWidth: 1,
      borderColor: colors.glassBorder,
      backgroundColor: colors.glassFill,
    },
    cancelText: {
      color: colors.textSecondary,
      fontSize: FontSize.md,
      fontWeight: '600',
    },
    saveButton: {
      flex: 1,
    },
  });
}
