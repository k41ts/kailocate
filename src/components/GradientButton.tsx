// ===========================
// Gradient Button Component
// ===========================

import React from 'react';
import {
  TouchableOpacity,
  Text,
  StyleSheet,
  ActivityIndicator,
  ViewStyle,
  TextStyle,
  View,
} from 'react-native';
import { useTheme } from '../context/ThemeContext';
import { ThemeColors } from '../constants/colors';
import { BorderRadius, FontSize, FontWeight, Spacing } from '../constants/theme';

interface GradientButtonProps {
  title: string;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
  colors?: readonly [string, string, ...string[]]; // kept for backwards compatibility
  style?: ViewStyle;
  textStyle?: TextStyle;
  size?: 'sm' | 'md' | 'lg';
}

export default function GradientButton({
  title,
  onPress,
  loading = false,
  disabled = false,
  style,
  textStyle,
  size = 'lg',
}: GradientButtonProps) {
  const { colors, isDark } = useTheme();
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

  const buttonBackgroundColor = disabled
    ? isDark
      ? '#3A3A5A'
      : '#E9ECEF'
    : colors.primary;

  const textColor = disabled
    ? isDark
      ? '#8E8E9A'
      : '#ADB5BD'
    : colors.white;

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

function getStyles(colors: ThemeColors) {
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
