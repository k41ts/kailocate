import { ReactNode, useEffect, useRef, useState } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Animated,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { ThemeColors } from '../constants/colors';
import { BorderRadius, FontSize, FontWeight, Spacing } from '../constants/theme';

const ENTER_MS = 200;
const EXIT_MS = 150;

interface DialogProps {
  visible: boolean;
  title: string;
  description?: string;
  /** Badge above the title; destructive dialogs use it to flag the stakes. */
  icon?: keyof typeof Ionicons.glyphMap;
  iconColor?: string;
  /** Android back button and the hardware dismiss gesture. */
  onRequestClose?: () => void;
  /** Body content: inputs, hints, anything between the text and the actions. */
  children?: ReactNode;
}

/**
 * The frame every dialog in the app shares: overlay, glass card, title block.
 *
 * Each dialog used to carry its own copy of these styles, which is how they
 * drifted apart on radius, text size and alignment. Anything that must look the
 * same across dialogs belongs here rather than in the callers.
 */
export default function Dialog({
  visible,
  title,
  description,
  icon,
  iconColor,
  onRequestClose,
  children,
}: DialogProps) {
  const { colors } = useTheme();
  const styles = getStyles(colors);

  const scaleAnim = useRef(new Animated.Value(0.9)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;
  // The Modal has to outlive `visible` or React Native tears it down before the
  // exit animation has a chance to play.
  const [mounted, setMounted] = useState(visible);

  useEffect(() => {
    if (visible) setMounted(true);

    const animation = Animated.parallel([
      Animated.spring(scaleAnim, {
        toValue: visible ? 1 : 0.9,
        useNativeDriver: true,
        tension: 60,
        friction: 7,
      }),
      Animated.timing(opacityAnim, {
        toValue: visible ? 1 : 0,
        duration: visible ? ENTER_MS : EXIT_MS,
        useNativeDriver: true,
      }),
    ]);

    animation.start(({ finished }) => {
      if (finished && !visible) setMounted(false);
    });

    return () => animation.stop();
  }, [visible, scaleAnim, opacityAnim]);

  return (
    <Modal
      transparent
      visible={mounted}
      animationType="none"
      onRequestClose={onRequestClose}
    >
      <Animated.View style={[styles.overlay, { opacity: opacityAnim }]}>
        <LinearGradient colors={colors.gradientOverlay} style={StyleSheet.absoluteFill} />
        <Animated.View style={{ width: '100%', transform: [{ scale: scaleAnim }] }}>
          <LinearGradient
            colors={colors.gradientSurface}
            style={styles.card}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
          >
            {icon && (
              <View
                style={[
                  styles.iconBadge,
                  { backgroundColor: (iconColor ?? colors.primary) + '20' },
                ]}
              >
                <Ionicons name={icon} size={24} color={iconColor ?? colors.primary} />
              </View>
            )}
            <Text style={styles.title}>{title}</Text>
            {description && <Text style={styles.description}>{description}</Text>}
            {children}
          </LinearGradient>
        </Animated.View>
      </Animated.View>
    </Modal>
  );
}

interface DialogActionProps {
  children: ReactNode;
}

/** A single full-width action, for dialogs that only report an outcome. */
export function DialogAction({ children }: DialogActionProps) {
  const { colors } = useTheme();
  const styles = getStyles(colors);
  return <View style={styles.actions}>{children}</View>;
}

interface DialogActionsProps {
  cancelText: string;
  onCancel: () => void;
  /** Disabled while the confirming action is in flight. */
  cancelDisabled?: boolean;
  /** The confirming control, normally a `GradientButton` with `size="md"`. */
  children: ReactNode;
}

/** The action row shared by every dialog: cancel on the left, confirm on the right. */
export function DialogActions({
  cancelText,
  onCancel,
  cancelDisabled = false,
  children,
}: DialogActionsProps) {
  const { colors } = useTheme();
  const styles = getStyles(colors);

  return (
    <View style={styles.actions}>
      <TouchableOpacity
        style={[styles.cancelButton, cancelDisabled && styles.cancelButtonDisabled]}
        onPress={onCancel}
        disabled={cancelDisabled}
      >
        <Text style={styles.cancelText}>{cancelText}</Text>
      </TouchableOpacity>
      <View style={styles.confirmSlot}>{children}</View>
    </View>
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
    card: {
      width: '100%',
      borderRadius: BorderRadius.xl,
      padding: Spacing.xl,
      borderWidth: 1,
      borderColor: colors.glassBorder,
      borderTopColor: colors.glassBorderTop,
    },
    iconBadge: {
      width: 48,
      height: 48,
      borderRadius: BorderRadius.full,
      justifyContent: 'center',
      alignItems: 'center',
      marginBottom: Spacing.base,
    },
    title: {
      color: colors.text,
      fontSize: FontSize.xl,
      fontWeight: FontWeight.bold,
      marginBottom: Spacing.xs,
    },
    description: {
      color: colors.textSecondary,
      fontSize: FontSize.sm,
      lineHeight: 20,
      marginBottom: Spacing.md,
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
    cancelButtonDisabled: {
      opacity: 0.5,
    },
    cancelText: {
      color: colors.textSecondary,
      fontSize: FontSize.md,
      fontWeight: FontWeight.semibold,
    },
    confirmSlot: {
      flex: 1,
    },
  });
}
