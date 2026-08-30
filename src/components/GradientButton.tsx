
import {
  TouchableOpacity,
  Text,
  StyleSheet,
  ActivityIndicator,
  ViewStyle,
  TextStyle,
} from 'react-native';
import { useTheme } from '../context/ThemeContext';
import { ThemeColors } from '../constants/colors';
import { BorderRadius, FontSize, FontWeight, Spacing } from '../constants/theme';

interface GradientButtonProps {
  title: string;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
  style?: ViewStyle;
  textStyle?: TextStyle;
  size?: 'sm' | 'md' | 'lg';
  /** `destructive` paints the button in the error colour for irreversible actions. */
  tone?: 'primary' | 'destructive';
}

export default function GradientButton({
  title,
  onPress,
  loading = false,
  disabled = false,
  style,
  textStyle,
  size = 'lg',
  tone = 'primary',
}: GradientButtonProps) {
  const { colors } = useTheme();
  const styles = getStyles(colors);
  
  const sizeStyles = {
    sm: { paddingVertical: Spacing.sm, paddingHorizontal: Spacing.base },
    md: { paddingVertical: Spacing.md, paddingHorizontal: Spacing.lg },
    lg: { paddingVertical: Spacing.base, paddingHorizontal: Spacing.xl },
  };

  const fontSizes = {
    sm: FontSize.sm,
    md: FontSize.base,
    lg: FontSize.lg,
  };

  const toneColor = tone === 'destructive' ? colors.error : colors.primary;
  const buttonBackgroundColor = disabled ? colors.surfaceLight : toneColor;
  const textColor = disabled ? colors.textMuted : colors.white;

  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={disabled || loading}
      activeOpacity={0.7}
      style={[
        styles.wrapper,
        sizeStyles[size],
        { backgroundColor: buttonBackgroundColor },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={textColor} size="small" />
      ) : (
        <Text
          style={[
            styles.text,
            { fontSize: fontSizes[size], color: textColor },
            textStyle,
          ]}
        >
          {title}
        </Text>
      )}
    </TouchableOpacity>
  );
}

function getStyles(_colors: ThemeColors) {
  return StyleSheet.create({
    wrapper: {
      borderRadius: BorderRadius.full,
      alignItems: 'center',
      justifyContent: 'center',
    },
    text: {
      fontWeight: FontWeight.semibold,
      letterSpacing: 0.3,
    },
  });
}
