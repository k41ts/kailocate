
import { useState, useEffect, useRef, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Animated,
  Dimensions,
  FlatList,
  RefreshControl,
} from "react-native";
import MapView, { Region } from 'react-native-maps';
import { BlurView } from 'expo-blur';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { ThemeColors } from '../constants/colors';
import {
  BorderRadius,
  FontSize,
  FontWeight,
  Layout,
  Spacing,
  Shadow,
  darkMapStyle,
  lightMapStyle,
} from '../constants/theme';
import { useAuth } from '../hooks/useAuth';
import { useLocation } from '../context/LocationContext';
import { useFriends } from '../hooks/useFriends';
import { hasCoordinates } from '../services/locationService';
import FriendMarker from '../components/FriendMarker';
import LastSeenBadge from '../components/LastSeenBadge';
import BatteryIndicator from '../components/BatteryIndicator';
import GpsOffBadge from '../components/GpsOffBadge';
import { FriendWithDetails } from '../types';
import { getAvatarColor } from '../utils/avatar';
import { getFriendLabel } from '../utils/friendName';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');
const BOTTOM_SHEET_MIN = 60; // Lowered because it now sits above the tab bar
const BOTTOM_SHEET_MAX = SCREEN_HEIGHT * 0.45;
const TAB_BAR_CLEARANCE = 90; // floating tab bar height plus its margin
const SHEET_OFFSET = TAB_BAR_CLEARANCE + BOTTOM_SHEET_MIN + 16;
// Where the status pills end, so the GPS notice stacks directly beneath them.
const HEADER_HEIGHT = Layout.headerTop + Layout.statusRowHeight + Spacing.base;

export default function HomeMapScreen() {
  const { colors, isDark } = useTheme();
  const styles = getStyles(colors, isDark);
  const insets = useSafeAreaInsets();
  const { userProfile } = useAuth();
  const { currentLocation, refreshLocation, servicesEnabled, promptEnableServices } =
    useLocation();
  const { friends, refreshFriends } = useFriends();

  const mapRef = useRef<MapView>(null);
  const [sheetExpanded, setSheetExpanded] = useState(false);
  const sheetAnim = useRef(new Animated.Value(BOTTOM_SHEET_MIN)).current;
  const [refreshing, setRefreshing] = useState(false);

  // Initial region (Jakarta default)
  const [region, setRegion] = useState<Region>({
    latitude: -6.2088,
    longitude: 106.8456,
    latitudeDelta: 0.05,
    longitudeDelta: 0.05,
  });

  // Centre on the first fix only. The position now refreshes every few seconds
  // while the app is open, and re-centring on each one would yank the map away
  // from wherever the user had panned to.
  const hasCentred = useRef(false);
  useEffect(() => {
    if (!currentLocation || hasCentred.current) return;
    hasCentred.current = true;
    const newRegion = {
      latitude: currentLocation.coords.latitude,
      longitude: currentLocation.coords.longitude,
      latitudeDelta: 0.02,
      longitudeDelta: 0.02,
    };
    setRegion(newRegion);
    mapRef.current?.animateToRegion(newRegion, 1000);
  }, [currentLocation]);

  const toggleSheet = () => {
    const toValue = sheetExpanded ? BOTTOM_SHEET_MIN : BOTTOM_SHEET_MAX;
    Animated.spring(sheetAnim, {
      toValue,
      useNativeDriver: false,
      friction: 8,
    }).start();
    setSheetExpanded(!sheetExpanded);
  };

  const goToFriend = (friend: FriendWithDetails) => {
    if (friend.location) {
      mapRef.current?.animateToRegion(
        {
          latitude: friend.location.latitude,
          longitude: friend.location.longitude,
          latitudeDelta: 0.01,
          longitudeDelta: 0.01,
        },
        800
      );
    }
  };

  const goToMyLocation = () => {
    if (currentLocation) {
      mapRef.current?.animateToRegion(
        {
          latitude: currentLocation.coords.latitude,
          longitude: currentLocation.coords.longitude,
          latitudeDelta: 0.01,
          longitudeDelta: 0.01,
        },
        800
      );
    }
  };

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await refreshLocation();
    refreshFriends();
    setRefreshing(false);
  }, [refreshLocation, refreshFriends]);

  const friendsWithLocation = friends.filter(
    (f) => hasCoordinates(f.location) && f.isLocationSharingEnabled
  );

  return (
    <View style={styles.container}>
      {/* Map */}
      <MapView
        ref={mapRef}
        style={styles.map}
        customMapStyle={isDark ? darkMapStyle : lightMapStyle}
        initialRegion={region}
        showsUserLocation
        showsMyLocationButton={false}
        showsCompass={false}
      >
        {/* Friend markers */}
        {friendsWithLocation.map((friend) => (
          <FriendMarker key={friend.uid} friend={friend} />
        ))}
      </MapView>

      {/* Top status bar */}
      <View style={styles.topBar}>
        <View style={[styles.topBarGradient, { paddingTop: insets.top + Layout.headerTop }]}>
          <BlurView 
            intensity={80} 
            tint={isDark ? 'dark' : 'light'} 
            style={[StyleSheet.absoluteFill, { backgroundColor: colors.blurSurface }]}
          />
          <View style={styles.statusContainer}>
            <View style={styles.statusItem}>
              <BlurView intensity={100} tint={isDark ? 'dark' : 'light'} style={StyleSheet.absoluteFill} />
              <Ionicons name="people" size={16} color={colors.secondary} />
              <Text style={styles.statusText}>
                {friendsWithLocation.length} berbagi
              </Text>
            </View>
            {userProfile?.isLocationSharingEnabled && (
              <View style={styles.statusItem}>
                <BlurView intensity={100} tint={isDark ? 'dark' : 'light'} style={StyleSheet.absoluteFill} />
                <View style={styles.liveDot} />
                <Text style={styles.statusText}>Berbagi aktif</Text>
              </View>
            )}
          </View>
        </View>
      </View>

      {/* GPS off notice */}
      {servicesEnabled === false && (
        <TouchableOpacity
          style={[styles.gpsBanner, { top: insets.top + HEADER_HEIGHT }]}
          onPress={promptEnableServices}
          activeOpacity={0.8}
        >
          <Ionicons name="warning" size={18} color={colors.warning} />
          <View style={styles.gpsBannerText}>
            <Text style={styles.gpsBannerTitle}>GPS mati</Text>
            <Text style={styles.gpsBannerBody}>
              Lokasimu berhenti diperbarui. Ketuk untuk menyalakan.
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={16} color={colors.textMuted} />
        </TouchableOpacity>
      )}

      {/* My location button */}
      <TouchableOpacity
        style={[styles.myLocationButton, { bottom: insets.bottom + SHEET_OFFSET }]}
        onPress={goToMyLocation}
      >
        <Ionicons name="navigate" size={22} color={colors.primary} />
      </TouchableOpacity>

      {/* Bottom sheet */}
      <Animated.View 
        style={[
          styles.bottomSheet, 
          { 
            height: sheetAnim, 
            bottom: insets.bottom + TAB_BAR_CLEARANCE
          }
        ]}
      >
        <BlurView 
          intensity={80} 
          tint={isDark ? 'dark' : 'light'} 
          style={[StyleSheet.absoluteFill, { backgroundColor: colors.blurSurface }]} 
        />
        {/* Handle */}
        <TouchableOpacity onPress={toggleSheet} style={styles.sheetHandle}>
          <View style={styles.handleBar} />
          <Text style={styles.sheetTitle}>
            Teman ({friendsWithLocation.length})
          </Text>
          <Ionicons
            name={sheetExpanded ? 'chevron-down' : 'chevron-up'}
            size={20}
            color={colors.textMuted}
          />
        </TouchableOpacity>

        {/* Friend list */}
        {sheetExpanded && (
          <FlatList
            data={friendsWithLocation}
            keyExtractor={(item) => item.uid}
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={onRefresh}
                tintColor={colors.primary}
              />
            }
            contentContainerStyle={styles.friendList}
            renderItem={({ item }) => (
              <TouchableOpacity
                style={styles.friendItem}
                onPress={() => goToFriend(item)}
              >
                <View
                  style={[
                    styles.friendAvatar,
                    { backgroundColor: getAvatarColor(item.uid) },
                  ]}
                >
                  <Text style={styles.friendAvatarText}>
                    {getFriendLabel(item).charAt(0).toUpperCase()}
                  </Text>
                </View>
                <View style={styles.friendInfo}>
                  <Text style={styles.friendName} numberOfLines={1}>
                    {getFriendLabel(item)}
                  </Text>
                  <View style={styles.friendMeta}>
                    <LastSeenBadge
                      timestamp={item.location?.lastUpdated ?? null}
                      compact
                    />
                    <BatteryIndicator
                      level={item.location?.batteryLevel ?? null}
                      compact
                    />
                    <GpsOffBadge location={item.location} compact />
                  </View>
                </View>
                <Ionicons name="chevron-forward" size={16} color={colors.textMuted} />
              </TouchableOpacity>
            )}
            ListEmptyComponent={
              <View style={styles.emptyContainer}>
                <Ionicons name="people-outline" size={32} color={colors.textMuted} />
                <Text style={styles.emptyText}>
                  Belum ada teman yang online
                </Text>
              </View>
            }
          />
        )}
      </Animated.View>
    </View>
  );
}

function getStyles(colors: ThemeColors, _isDark: boolean) {
  return StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  map: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  topBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    overflow: 'hidden',
  },
  topBarGradient: {
    paddingBottom: Spacing.base,
    paddingHorizontal: Spacing.lg,
  },
  statusContainer: {
    flexDirection: 'row',
    gap: Spacing.base,
  },
  statusItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: Spacing.md,
    paddingVertical: 6,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.glassFill,
    overflow: 'hidden',
    ...Shadow.glow,
  },
  statusText: {
    color: colors.textSecondary,
    fontSize: FontSize.xs,
    fontWeight: FontWeight.medium,
  },
  liveDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.success,
  },
  gpsBanner: {
    position: 'absolute',
    left: Spacing.lg,
    right: Spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    paddingHorizontal: Spacing.base,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.lg,
    backgroundColor: colors.surfaceElevated,
    borderWidth: 1,
    borderColor: colors.warning + '50',
    ...Shadow.md,
  },
  gpsBannerText: {
    flex: 1,
    gap: 2,
  },
  gpsBannerTitle: {
    color: colors.text,
    fontSize: FontSize.md,
    fontWeight: FontWeight.semibold,
  },
  gpsBannerBody: {
    color: colors.textSecondary,
    fontSize: FontSize.xs,
  },
  myLocationButton: {
    position: 'absolute',
    right: Spacing.lg,
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.surface,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    ...Shadow.md,
  },
  bottomSheet: {
    position: 'absolute',
    left: Spacing.lg,
    right: Spacing.lg,
    backgroundColor: 'transparent',
    borderRadius: BorderRadius.xl,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
    ...Shadow.glow,
  },
  sheetHandle: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
  },
  handleBar: {
    position: 'absolute',
    top: 8,
    left: '50%',
    marginLeft: -20,
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.border,
  },
  sheetTitle: {
    flex: 1,
    color: colors.text,
    fontSize: FontSize.base,
    fontWeight: FontWeight.semibold,
    marginTop: 8,
  },
  friendList: {
    paddingHorizontal: Spacing.base,
    paddingBottom: Spacing.lg, 
  },
  friendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.divider,
  },
  friendAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: Spacing.md,
  },
  friendAvatarText: {
    color: colors.white,
    fontSize: FontSize.md,
    fontWeight: FontWeight.bold,
  },
  friendInfo: {
    flex: 1,
    gap: 2,
  },
  friendName: {
    color: colors.text,
    fontSize: FontSize.md,
    fontWeight: FontWeight.medium,
  },
  friendMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: Spacing.xl,
    gap: Spacing.sm,
  },
  emptyText: {
    color: colors.textMuted,
    fontSize: FontSize.sm,
  },
});
}
