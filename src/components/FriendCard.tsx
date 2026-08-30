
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
import { FontSize, FontWeight, Spacing } from '../constants/theme';
import { FriendWithDetails } from '../types';
import LastSeenBadge from './LastSeenBadge';
import BatteryIndicator from './BatteryIndicator';
import GpsOffBadge from './GpsOffBadge';
import { getAvatarColor, getInitials } from '../utils/avatar';
import { getFriendLabel } from '../utils/friendName';

interface FriendCardProps {
  friend: FriendWithDetails;
  onRemove: (uid: string) => void;
  onRename: (friend: FriendWithDetails) => void;
}

export default function FriendCard({ friend, onRemove, onRename }: FriendCardProps) {
  const { colors } = useTheme();
  const styles = getStyles(colors);

  const label = getFriendLabel(friend);

  const handleRemove = () => {
    Alert.alert(
      'Hapus Teman',
      `Yakin ingin menghapus ${label} dari daftar teman?`,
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
      colors={colors.gradientSurface}
      style={styles.card}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
    >
      {/* Glow Effect behind avatar */}
      <View style={[styles.avatarGlow, { backgroundColor: avatarColor }]} />

      {/* Avatar */}
      <View style={[styles.avatar, { backgroundColor: avatarColor }]}>
        <Text style={styles.avatarText}>{getInitials(label)}</Text>
        {friend.isLocationSharingEnabled && friend.location && (
          <View style={styles.onlineIndicator} />
        )}
      </View>

      {/* Info */}
      <View style={styles.info}>
        <Text style={styles.name} numberOfLines={1}>
          {label}
        </Text>
        {friend.nickname && (
          <Text style={styles.realName} numberOfLines={1}>
            {friend.displayName}
          </Text>
        )}
        <View style={styles.statusRow}>
          <LastSeenBadge
            timestamp={friend.location?.lastUpdated ?? null}
          />
          {friend.location && (
            <BatteryIndicator level={friend.location.batteryLevel} />
          )}
          <GpsOffBadge location={friend.location} />
        </View>
        {!friend.isLocationSharingEnabled && (
          <Text style={styles.sharingOff}>Berbagi lokasi nonaktif</Text>
        )}
      </View>

      {/* Actions */}
      <TouchableOpacity
        style={styles.actionButton}
        onPress={() => onRename(friend)}
        accessibilityLabel={`Ubah nama ${label}`}
      >
        <Ionicons name="pencil" size={18} color={colors.textSecondary} />
      </TouchableOpacity>
      <TouchableOpacity style={styles.actionButtonDanger} onPress={handleRemove}>
        <Ionicons name="close-circle" size={20} color={colors.error} />
      </TouchableOpacity>
    </LinearGradient>
  );
}

function getStyles(colors: ThemeColors) {
  return StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 20,
    padding: Spacing.md,
    marginBottom: Spacing.md,
    borderWidth: 1,
    borderColor: colors.glassBorder,
    borderTopColor: colors.glassBorderTop,
    borderLeftColor: colors.glassBorderLeft,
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
    shadowColor: colors.white,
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
    borderColor: colors.glassBorderLeft,
  },
  avatarText: {
    color: colors.white,
    fontSize: FontSize.lg,
    fontWeight: FontWeight.bold,
    letterSpacing: 1,
  },
  onlineIndicator: {
    position: 'absolute',
    bottom: -2,
    right: -2,
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: colors.success,
    borderWidth: 2,
    borderColor: colors.background,
  },
  info: {
    flex: 1,
    gap: 6,
  },
  name: {
    color: colors.text,
    fontSize: FontSize.lg,
    fontWeight: FontWeight.bold,
    letterSpacing: 0.5,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  realName: {
    color: colors.textMuted,
    fontSize: FontSize.xs,
  },
  actionButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    marginLeft: Spacing.sm,
    backgroundColor: colors.glassFill,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.glassBorder,
  },
  sharingOff: {
    color: colors.textMuted,
    fontSize: FontSize.xs,
    fontStyle: 'italic',
  },
  actionButtonDanger: {
    width: 40,
    height: 40,
    borderRadius: 20,
    marginLeft: Spacing.sm,
    backgroundColor: colors.error + '1A',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.error + '33',
  },
});
}
