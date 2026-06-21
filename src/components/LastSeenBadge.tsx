// ===========================
// Last Seen Badge Component
// ===========================

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { ThemeColors } from '../constants/colors';
import { BorderRadius, FontSize, FontWeight, Spacing } from '../constants/theme';
import { getTimeAgo, TimeAgoResult } from '../utils/timeAgo';

interface LastSeenBadgeProps {
  timestamp: number | null;
  compact?: boolean;
}

function getLevelColor(level: TimeAgoResult['level'], colors: ThemeColors): string {
  switch (level) {
    case 'recent': return colors.lastSeenRecent;
    case 'medium': return colors.lastSeenMedium;
    case 'old': return colors.lastSeenOld;
    case 'veryOld': return colors.lastSeenVeryOld;
  }
}

const levelIcons: Record<TimeAgoResult['level'], keyof typeof Ionicons.glyphMap> = {
  recent: 'radio-button-on',
  medium: 'time-outline',
  old: 'time-outline',
  veryOld: 'alert-circle-outline',
};

export default function LastSeenBadge({
  timestamp,
  compact = false,
}: LastSeenBadgeProps) {
  const { colors, isDark } = useTheme();
  const styles = getStyles(colors);
  if (!timestamp) {
    return (
      <View style={[styles.badge, { backgroundColor: 'rgba(142,142,154,0.15)' }]}>
        <Ionicons name="help-circle-outline" size={compact ? 10 : 12} color={colors.textMuted} />
        <Text style={[styles.text, compact && styles.compactText, { color: colors.textMuted }]}>
          Tidak diketahui
        </Text>
      </View>
    );
  }

  const { text, level } = getTimeAgo(timestamp);
  const color = getLevelColor(level, colors);
  const icon = levelIcons[level];

  return (
    <View
      style={[
        styles.badge,
        { backgroundColor: `${color}15` },
        compact && styles.compactBadge,
      ]}
    >
      <Ionicons name={icon} size={compact ? 10 : 12} color={color} />
      <Text
        style={[
          styles.text,
          { color },
          compact && styles.compactText,
        ]}
        numberOfLines={1}
      >
        {text}
      </Text>
    </View>
  );
}

function getStyles(colors: ThemeColors) {
  return StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.sm,
    gap: 4,
    alignSelf: 'flex-start',
  },
  compactBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  text: {
    fontSize: FontSize.xs,
    fontWeight: FontWeight.medium,
  },
  compactText: {
    fontSize: 9,
  },
});
}
