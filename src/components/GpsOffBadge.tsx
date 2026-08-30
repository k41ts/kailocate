import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { ThemeColors } from '../constants/colors';
import { BorderRadius, FontSize, FontWeight, Spacing } from '../constants/theme';
import { LocationData } from '../types';

interface GpsOffBadgeProps {
  location: LocationData | null;
  compact?: boolean;
}

/**
 * Flags a friend whose device reported that location is switched off.
 *
 * Renders nothing unless the flag is explicitly `false`: documents written
 * before this was tracked carry no flag at all, and a missing one must not be
 * read as bad news.
 */
export default function GpsOffBadge({ location, compact = false }: GpsOffBadgeProps) {
  const { colors } = useTheme();
  const styles = getStyles(colors);

  if (location?.servicesEnabled !== false) return null;

  return (
    <View style={[styles.badge, compact && styles.compactBadge]}>
      <Ionicons
        name="location-outline"
        size={compact ? 10 : 12}
        color={colors.warning}
      />
      <Text style={[styles.text, compact && styles.compactText]}>GPS mati</Text>
    </View>
  );
}

function getStyles(colors: ThemeColors) {
  return StyleSheet.create({
    badge: {
      flexDirection: 'row',
      alignItems: 'center',
      alignSelf: 'flex-start',
      gap: 4,
      paddingHorizontal: Spacing.sm,
      paddingVertical: Spacing.xs,
      borderRadius: BorderRadius.sm,
      backgroundColor: colors.warning + '20',
    },
    compactBadge: {
      paddingHorizontal: 6,
      paddingVertical: 2,
    },
    text: {
      color: colors.warning,
      fontSize: FontSize.xs,
      fontWeight: FontWeight.medium,
    },
    compactText: {
      fontSize: FontSize.xxs,
    },
  });
}
