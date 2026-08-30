
import { View, Text, StyleSheet } from 'react-native';
import { Marker, Callout } from 'react-native-maps';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { ThemeColors } from '../constants/colors';
import { BorderRadius, FontSize, FontWeight, Shadow, Spacing } from '../constants/theme';
import { FriendWithDetails } from '../types';
import LastSeenBadge from './LastSeenBadge';
import BatteryIndicator from './BatteryIndicator';
import GpsOffBadge from './GpsOffBadge';
import { getAvatarColor, getInitials } from '../utils/avatar';
import { getFriendLabel } from '../utils/friendName';
import { hasCoordinates } from '../services/locationService';

interface FriendMarkerProps {
  friend: FriendWithDetails;
}

export default function FriendMarker({ friend }: FriendMarkerProps) {
  const { colors } = useTheme();
  const styles = getStyles(colors);
  if (!friend.location || !hasCoordinates(friend.location)) return null;

  const avatarColor = getAvatarColor(friend.uid);
  const label = getFriendLabel(friend);
  const gpsOff = friend.location.servicesEnabled === false;

  return (
    <Marker
      coordinate={{
        latitude: friend.location.latitude,
        longitude: friend.location.longitude,
      }}
      title={label}
    >
      {/* Custom marker view */}
      <View style={styles.markerContainer}>
        <View style={[styles.markerBubble, { borderColor: avatarColor }]}>
          <Text style={[styles.markerText, { color: avatarColor }]}>
            {getInitials(label)}
          </Text>
          {/* Readable at a glance, so a stale pin does not pass for a live one. */}
          {gpsOff && (
            <View style={styles.markerWarning}>
              <Ionicons name="alert" size={10} color={colors.textInverse} />
            </View>
          )}
        </View>
        <View style={[styles.markerArrow, { borderTopColor: avatarColor }]} />
      </View>

      {/* Callout with details */}
      <Callout tooltip style={styles.calloutContainer}>
        <View style={styles.callout}>
          <View style={styles.calloutHeader}>
            <View style={[styles.calloutAvatar, { backgroundColor: avatarColor }]}>
              <Text style={styles.calloutAvatarText}>
                {getInitials(label)}
              </Text>
            </View>
            <Text style={styles.calloutName} numberOfLines={1}>
              {label}
            </Text>
          </View>
          {/* Both badges draw their own icon, so the row adds none of its own. */}
          <View style={styles.calloutInfo}>
            <LastSeenBadge timestamp={friend.location.lastUpdated} compact />
            <BatteryIndicator level={friend.location.batteryLevel} compact />
          </View>
          <GpsOffBadge location={friend.location} compact />
        </View>
        <View style={styles.calloutTail} />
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
    backgroundColor: colors.mapOverlay,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    ...Shadow.md,
  },
  markerText: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.bold,
  },
  markerWarning: {
    position: 'absolute',
    top: -4,
    right: -4,
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: colors.warning,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: colors.mapOverlay,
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
    width: 216,
    alignItems: 'center',
  },
  callout: {
    width: '100%',
    backgroundColor: colors.mapOverlay,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: colors.mapOverlayBorder,
    ...Shadow.md,
  },
  // Points the bubble at the marker it belongs to.
  calloutTail: {
    width: 0,
    height: 0,
    borderLeftWidth: 7,
    borderRightWidth: 7,
    borderTopWidth: 8,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    borderTopColor: colors.mapOverlay,
    marginTop: -1,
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
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    marginBottom: Spacing.xs,
  },
});
}
