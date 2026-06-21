// ===========================
// Battery Indicator Component
// ===========================

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { ThemeColors } from '../constants/colors';
import { FontSize, FontWeight, Spacing } from '../constants/theme';

interface BatteryIndicatorProps {
  level: number | null;
  compact?: boolean;
}

function getBatteryIcon(level: number): keyof typeof Ionicons.glyphMap {
  if (level >= 75) return 'battery-full';
  if (level >= 50) return 'battery-half';
  if (level >= 20) return 'battery-half';
  return 'battery-dead';
}

function getBatteryColor(level: number, colors: ThemeColors): string {
  if (level >= 50) return colors.batteryHigh;
  if (level >= 20) return colors.batteryMedium;
  return colors.batteryLow;
}

export default function BatteryIndicator({
  level,
  compact = false,
}: BatteryIndicatorProps) {
  const { colors, isDark } = useTheme();
  const styles = getStyles(colors);
  if (level === null || level === undefined) {
    return (
      <View style={styles.container}>
        <Ionicons
          name="battery-dead"
          size={compact ? 14 : 16}
          color={colors.textMuted}
        />
        {!compact && <Text style={[styles.text, { color: colors.textMuted }]}>--%</Text>}
      </View>
    );
  }

  const color = getBatteryColor(level, colors);
  const icon = getBatteryIcon(level);

  return (
    <View style={styles.container}>
      <Ionicons name={icon} size={compact ? 14 : 16} color={color} />
      <Text style={[styles.text, { color }, compact && styles.compactText]}>
        {level}%
      </Text>
    </View>
  );
}

function getStyles(colors: ThemeColors) {
  return StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  text: {
    fontSize: FontSize.xs,
    fontWeight: FontWeight.semibold,
  },
  compactText: {
    fontSize: 9,
  },
});
}
