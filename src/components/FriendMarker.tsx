// ===========================
// Friend Marker Component
// ===========================

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Marker, Callout } from 'react-native-maps';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { ThemeColors } from '../constants/colors';
import { BorderRadius, FontSize, FontWeight, Spacing } from '../constants/theme';
import { FriendWithDetails } from '../types';
import LastSeenBadge from './LastSeenBadge';
import BatteryIndicator from './BatteryIndicator';

interface FriendMarkerProps {
  friend: FriendWithDetails;
}

function getInitials(name: string): string {
  return name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
}

function getAvatarColor(uid: string): string {
  const colors = [
    '#6C63FF', '#00D2FF', '#FF6B6B', '#00E676',
    '#FF9800', '#E040FB', '#448AFF', '#FFD600',
  ];
  let hash = 0;
  for (let i = 0; i < uid.length; i++) {
    hash = uid.charCodeAt(i) + ((hash << 5) - hash);
  }
  return colors[Math.abs(hash) % colors.length];
}

export default function FriendMarker({ friend }: FriendMarkerProps) {
  const { colors, isDark } = useTheme();
  const styles = getStyles(colors);
  if (!friend.location) return null;

  const avatarColor = getAvatarColor(friend.uid);

  return (
    <Marker
      coordinate={{
        latitude: friend.location.latitude,
        longitude: friend.location.longitude,
      }}
      title={friend.displayName}
    >
      {/* Custom marker view */}
      <View style={styles.markerContainer}>
        <View style={[styles.markerBubble, { borderColor: avatarColor }]}>
          <Text style={[styles.markerText, { color: avatarColor }]}>
            {getInitials(friend.displayName)}
          </Text>
        </View>
        <View style={[styles.markerArrow, { borderTopColor: avatarColor }]} />
      </View>

      {/* Callout with details */}
      <Callout tooltip style={styles.calloutContainer}>
        <View style={styles.callout}>
          <View style={styles.calloutHeader}>
            <View style={[styles.calloutAvatar, { backgroundColor: avatarColor }]}>
              <Text style={styles.calloutAvatarText}>
                {getInitials(friend.displayName)}
              </Text>
            </View>
            <Text style={styles.calloutName}>{friend.displayName}</Text>
          </View>
          <View style={styles.calloutInfo}>
            <View style={styles.calloutRow}>
              <Ionicons name="time-outline" size={14} color={colors.textMuted} />
              <LastSeenBadge timestamp={friend.location.lastUpdated} compact />
            </View>
            <View style={styles.calloutRow}>
              <Ionicons name="battery-half" size={14} color={colors.textMuted} />
              <BatteryIndicator level={friend.location.batteryLevel} compact />
            </View>
          </View>
        </View>
      </Callout>
    </Marker>
  );
}

function getStyles(colors: ThemeColors) {
  return StyleSheet.create({
  markerContainer: {
    alignItems: 'center',
  },
  markerBubble: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.surface,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.4,
    shadowRadius: 4,
    elevation: 5,
  },
  markerText: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.bold,
  },
  markerArrow: {
    width: 0,
    height: 0,
    borderLeftWidth: 6,
    borderRightWidth: 6,
    borderTopWidth: 8,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    marginTop: -1,
  },
  calloutContainer: {
    width: 200,
  },
  callout: {
    backgroundColor: colors.surface,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  calloutHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: Spacing.sm,
  },
  calloutAvatar: {
    width: 28,
    height: 28,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: Spacing.sm,
  },
  calloutAvatarText: {
    color: colors.white,
    fontSize: FontSize.xs,
    fontWeight: FontWeight.bold,
  },
  calloutName: {
    color: colors.text,
    fontSize: FontSize.md,
    fontWeight: FontWeight.semibold,
    flex: 1,
  },
  calloutInfo: {
    gap: 6,
  },
  calloutRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
});
}
