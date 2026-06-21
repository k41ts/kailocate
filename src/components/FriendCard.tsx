// ===========================
// Friend Card Component - Liquid Glass Redesign
// ===========================

import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { ThemeColors } from '../constants/colors';
import { BorderRadius, FontSize, FontWeight, Spacing, Shadow } from '../constants/theme';
import { FriendWithDetails } from '../types';
import LastSeenBadge from './LastSeenBadge';
import BatteryIndicator from './BatteryIndicator';

interface FriendCardProps {
  friend: FriendWithDetails;
  onRemove: (uid: string) => void;
  onLocate?: (friend: FriendWithDetails) => void;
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
    '#6366F1', '#3B82F6', '#EC4899', '#10B981',
    '#F59E0B', '#8B5CF6', '#06B6D4', '#F43F5E',
  ];
  let hash = 0;
  for (let i = 0; i < uid.length; i++) {
    hash = uid.charCodeAt(i) + ((hash << 5) - hash);
  }
  return colors[Math.abs(hash) % colors.length];
}

export default function FriendCard({
  friend,
  onRemove,
  onLocate,
}: FriendCardProps) {
  const { colors } = useTheme();
  const styles = getStyles();

  const handleRemove = () => {
    Alert.alert(
      'Hapus Teman',
      `Yakin ingin menghapus ${friend.displayName} dari daftar teman?`,
      [
        { text: 'Batal', style: 'cancel' },
        {
          text: 'Hapus',
          style: 'destructive',
          onPress: () => onRemove(friend.uid),
        },
      ]
    );
  };

  const avatarColor = getAvatarColor(friend.uid);

  return (
    <LinearGradient
      colors={['rgba(255,255,255,0.1)', 'rgba(255,255,255,0.02)']}
      style={styles.card}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
    >
      {/* Glow Effect behind avatar */}
      <View style={[styles.avatarGlow, { backgroundColor: avatarColor }]} />
      
      {/* Avatar */}
      <View style={[styles.avatar, { backgroundColor: avatarColor }]}>
        <Text style={styles.avatarText}>{getInitials(friend.displayName)}</Text>
        {friend.isLocationSharingEnabled && friend.location && (
          <View style={styles.onlineIndicator} />
        )}
      </View>

      {/* Info */}
      <View style={styles.info}>
        <Text style={styles.name} numberOfLines={1}>
          {friend.displayName}
        </Text>
        <View style={styles.statusRow}>
          <LastSeenBadge
            timestamp={friend.location?.lastUpdated ?? null}
          />
          {friend.location && (
            <BatteryIndicator level={friend.location.batteryLevel} />
          )}
        </View>
        {!friend.isLocationSharingEnabled && (
          <Text style={styles.sharingOff}>Berbagi lokasi nonaktif</Text>
        )}
      </View>

      {/* Actions */}
      <View style={styles.actions}>
        {friend.location && onLocate && (
          <TouchableOpacity
            style={styles.actionButton}
            onPress={() => onLocate(friend)}
          >
            <Ionicons name="navigate" size={18} color="#38BDF8" />
          </TouchableOpacity>
        )}
        <TouchableOpacity
          style={styles.actionButtonDanger}
          onPress={handleRemove}
        >
          <Ionicons name="close-circle" size={20} color="#F87171" />
        </TouchableOpacity>
      </View>
    </LinearGradient>
  );
}

function getStyles() {
  return StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 20,
    padding: Spacing.md,
    marginBottom: Spacing.md,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.15)',
    borderTopColor: 'rgba(255,255,255,0.3)',
    borderLeftColor: 'rgba(255,255,255,0.2)',
    overflow: 'visible', // allow glow to bleed if needed
  },
  avatarGlow: {
    position: 'absolute',
    left: Spacing.md,
    width: 48,
    height: 48,
    borderRadius: 24,
    opacity: 0.4,
    transform: [{ scale: 1.3 }],
    shadowColor: '#fff',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 1,
    shadowRadius: 15,
  },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: Spacing.md,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.3)',
  },
  avatarText: {
    color: '#FFFFFF',
    fontSize: FontSize.lg,
    fontWeight: 'bold',
    letterSpacing: 1,
  },
  onlineIndicator: {
    position: 'absolute',
    bottom: -2,
    right: -2,
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: '#4ADE80',
    borderWidth: 2,
    borderColor: '#0F172A',
  },
  info: {
    flex: 1,
    gap: 6,
  },
  name: {
    color: '#FFFFFF',
    fontSize: FontSize.lg,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  sharingOff: {
    color: '#94A3B8',
    fontSize: FontSize.xs,
    fontStyle: 'italic',
  },
  actions: {
    flexDirection: 'row',
    gap: 10,
    marginLeft: Spacing.sm,
  },
  actionButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.15)',
  },
  actionButtonDanger: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(248,113,113,0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(248,113,113,0.2)',
  },
});
}
