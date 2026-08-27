
import { useState, useRef, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Switch,
  TouchableOpacity,
  Alert,
  Animated,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import * as Clipboard from 'expo-clipboard';
import { BorderRadius, FontSize, FontWeight, Spacing, Shadow } from '../constants/theme';
import { useAuth } from '../hooks/useAuth';
import { useLocation } from '../context/LocationContext';
import {
  updateLocationSharingEnabled,
  updateTrackingMode,
} from '../services/userService';
import { DEFAULT_TRACKING_MODE } from '../services/locationTask';
import { TrackingMode, TrackingIssue } from '../types';
import { useTheme } from '../context/ThemeContext';
import { ThemeColors } from '../constants/colors';
import ConfirmModal from '../components/ConfirmModal';
import { getInitials } from '../utils/avatar';

// Each of these needs the user to go and change something, so the text says
// what to do rather than only what went wrong.
const TRACKING_ISSUE_TEXT: Record<TrackingIssue, string> = {
  'permission-denied':
    'Izin lokasi "Izinkan sepanjang waktu" belum diberikan. Buka Pengaturan Android > Aplikasi > KaiLocate > Izin > Lokasi.',
  'background-restricted':
    'Android membatasi tugas latar belakang untuk aplikasi ini. Matikan penghematan baterai untuk KaiLocate.',
  'start-failed': 'Pelacakan gagal dijalankan. Coba matikan lalu nyalakan lagi Berbagi Lokasi.',
};

const MODE_OPTIONS: {
  mode: TrackingMode;
  label: string;
  description: string;
  icon: keyof typeof Ionicons.glyphMap;
}[] = [
  {
    mode: 'live',
    label: 'Pelacakan Langsung',
    description: 'Perbarui tiap menit. Notifikasi tetap tampil, baterai lebih boros.',
    icon: 'navigate-circle',
  },
  {
    mode: 'daily',
    label: 'Sehari Sekali',
    description: 'Ambil lokasi otomatis sekali sehari. Hemat baterai, tanpa notifikasi.',
    icon: 'calendar',
  },
];

export default function SettingsScreen() {
  const { colors, themeMode, setThemeMode } = useTheme();
  const styles = getStyles(colors);
  
  const { user, userProfile, signOut, refreshProfile } = useAuth();
  const { isTracking, activeMode, trackingIssue, stopTracking } = useLocation();

  const [locationSharing, setLocationSharing] = useState(
    userProfile?.isLocationSharingEnabled ?? true
  );
  const [logoutLoading, setLogoutLoading] = useState(false);
  const [codeCopied, setCodeCopied] = useState(false);
  const [logoutModalVisible, setLogoutModalVisible] = useState(false);

  const trackingMode = userProfile?.trackingMode ?? DEFAULT_TRACKING_MODE;

  // Animations
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 600,
      useNativeDriver: true,
    }).start();
  }, []);

  useEffect(() => {
    setLocationSharing(userProfile?.isLocationSharingEnabled ?? true);
  }, [userProfile]);

  const handleToggleLocationSharing = async (value: boolean) => {
    if (!user) return;
    setLocationSharing(value);
    try {
      await updateLocationSharingEnabled(user.uid, value);
      // LocationContext watches the profile and starts or stops the OS task
      await refreshProfile();
    } catch (_err) {
      setLocationSharing(!value);
      Alert.alert('Gagal', 'Gagal mengubah pengaturan berbagi lokasi');
    }
  };

  const handleSelectMode = async (mode: TrackingMode) => {
    if (!user || mode === trackingMode) return;
    try {
      await updateTrackingMode(user.uid, mode);
      await refreshProfile();
    } catch {
      Alert.alert('Gagal', 'Gagal mengubah mode pelacakan');
    }
  };

  const handleConfirmLogout = async () => {
    setLogoutLoading(true);
    try {
      await stopTracking();
      await signOut();
    } catch {
      Alert.alert('Gagal', 'Gagal keluar');
    } finally {
      setLogoutLoading(false);
      setLogoutModalVisible(false);
    }
  };

  const copyShareCode = async () => {
    if (userProfile?.shareCode) {
      await Clipboard.setStringAsync(userProfile.shareCode);
      setCodeCopied(true);
      setTimeout(() => setCodeCopied(false), 2000);
    }
  };

  return (
    <View style={styles.container}>
      <Animated.View style={[styles.content, { opacity: fadeAnim }]}>
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
        >
          {/* Header */}
          <View style={styles.header}>
            <Text style={styles.headerTitle}>Pengaturan</Text>
          </View>

          {/* Profile Section */}
          <View style={styles.profileSection}>
            <LinearGradient
              colors={[colors.primary, colors.secondary]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.avatar}
            >
              <Text style={styles.avatarText}>
                {getInitials(userProfile?.displayName ?? 'U')}
              </Text>
            </LinearGradient>
            <Text style={styles.profileName}>
              {userProfile?.displayName ?? 'Pengguna'}
            </Text>
            <Text style={styles.profileEmail}>{user?.email ?? ''}</Text>
            <TouchableOpacity onPress={copyShareCode} style={styles.shareCodeBadge}>
              <Ionicons name="key" size={14} color={colors.primary} />
              <Text style={styles.shareCodeBadgeText}>
                {userProfile?.shareCode ?? '------'}
              </Text>
              <Ionicons
                name={codeCopied ? 'checkmark-circle' : 'copy-outline'}
                size={14}
                color={codeCopied ? colors.success : colors.textMuted}
              />
            </TouchableOpacity>
          </View>

          {/* Location Settings */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Lokasi</Text>

            <View style={styles.settingItem}>
              <View style={styles.settingInfo}>
                <View style={[styles.settingIcon, { backgroundColor: colors.primary + '20' }]}>
                  <Ionicons name="location" size={20} color={colors.primary} />
                </View>
                <View style={styles.settingText}>
                  <Text style={styles.settingLabel}>Berbagi Lokasi</Text>
                  <Text style={styles.settingDescription}>
                    {locationSharing
                      ? 'Lokasi kamu dibagikan ke teman'
                      : 'Lokasi kamu tidak dibagikan'}
                  </Text>
                </View>
              </View>
              <Switch
                value={locationSharing}
                onValueChange={handleToggleLocationSharing}
                trackColor={{
                  false: colors.surfaceLight,
                  true: colors.primary + '60',
                }}
                thumbColor={locationSharing ? colors.primary : colors.textMuted}
              />
            </View>

            {locationSharing && (
              <View style={styles.modeGroup}>
                {MODE_OPTIONS.map((option) => {
                  const selected = trackingMode === option.mode;
                  return (
                    <TouchableOpacity
                      key={option.mode}
                      style={[styles.modeOption, selected && styles.modeOptionActive]}
                      activeOpacity={0.7}
                      onPress={() => handleSelectMode(option.mode)}
                    >
                      <View
                        style={[
                          styles.settingIcon,
                          { backgroundColor: colors.primary + (selected ? '30' : '15') },
                        ]}
                      >
                        <Ionicons
                          name={option.icon}
                          size={20}
                          color={selected ? colors.primary : colors.textMuted}
                        />
                      </View>
                      <View style={styles.settingText}>
                        <Text style={styles.settingLabel}>{option.label}</Text>
                        <Text style={styles.settingDescription}>{option.description}</Text>
                      </View>
                      <Ionicons
                        name={selected ? 'radio-button-on' : 'radio-button-off'}
                        size={20}
                        color={selected ? colors.primary : colors.textMuted}
                      />
                    </TouchableOpacity>
                  );
                })}
              </View>
            )}

            <View style={styles.settingItem}>
              <View style={styles.settingInfo}>
                <View style={[styles.settingIcon, { backgroundColor: colors.secondary + '20' }]}>
                  <Ionicons name="pulse" size={20} color={colors.secondary} />
                </View>
                <View style={styles.settingText}>
                  <Text style={styles.settingLabel}>Status Tracking</Text>
                  <Text style={styles.settingDescription}>
                    {activeMode === 'live'
                      ? 'Pelacakan langsung berjalan'
                      : activeMode === 'daily'
                      ? 'Terjadwal sehari sekali'
                      : 'Tidak ada pelacakan berjalan'}
                  </Text>
                  {trackingIssue && (
                    <Text style={styles.settingProblem}>
                      {TRACKING_ISSUE_TEXT[trackingIssue]}
                    </Text>
                  )}
                </View>
              </View>
              <View
                style={[
                  styles.statusDot,
                  {
                    backgroundColor: isTracking
                      ? colors.success
                      : trackingIssue
                      ? colors.error
                      : colors.textMuted,
                  },
                ]}
              />
            </View>
          </View>

          {/* Theme Settings */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Tampilan</Text>
            <TouchableOpacity 
              style={styles.settingItem} 
              activeOpacity={0.7}
              onPress={() => {
                if (themeMode === 'system') setThemeMode('dark');
                else if (themeMode === 'dark') setThemeMode('light');
                else setThemeMode('system');
              }}
            >
              <View style={styles.settingInfo}>
                <View style={[styles.settingIcon, { backgroundColor: colors.accent + '20' }]}>
                  <Ionicons 
                    name={themeMode === 'system' ? 'phone-portrait-outline' : (themeMode === 'dark' ? 'moon-outline' : 'sunny-outline')} 
                    size={20} 
                    color={colors.accent} 
                  />
                </View>
                <View style={styles.settingText}>
                  <Text style={styles.settingLabel}>Tema Aplikasi</Text>
                  <Text style={styles.settingDescription}>
                    {themeMode === 'system' ? 'Mengikuti Sistem' : (themeMode === 'dark' ? 'Gelap (Dark)' : 'Terang (Light)')}
                  </Text>
                </View>
              </View>
              <Ionicons name="refresh" size={20} color={colors.textMuted} />
            </TouchableOpacity>
          </View>

          {/* About Section */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Tentang</Text>

            <View style={styles.settingItem}>
              <View style={styles.settingInfo}>
                <View style={[styles.settingIcon, { backgroundColor: colors.info + '20' }]}>
                  <Ionicons name="information-circle" size={20} color={colors.info} />
                </View>
                <View style={styles.settingText}>
                  <Text style={styles.settingLabel}>Versi Aplikasi</Text>
                  <Text style={styles.settingDescription}>1.0.0</Text>
                </View>
              </View>
            </View>

            <View style={styles.settingItem}>
              <View style={styles.settingInfo}>
                <View style={[styles.settingIcon, { backgroundColor: colors.success + '20' }]}>
                  <Ionicons name="time" size={20} color={colors.success} />
                </View>
                <View style={styles.settingText}>
                  <Text style={styles.settingLabel}>Interval Update</Text>
                  <Text style={styles.settingDescription}>
                    {trackingMode === 'live' ? 'Setiap menit' : 'Sekali sehari'}
                  </Text>
                </View>
              </View>
            </View>
          </View>

          {/* Logout */}
          <View style={styles.logoutSection}>
            <TouchableOpacity
              onPress={() => setLogoutModalVisible(true)}
              style={styles.logoutButton}
              activeOpacity={0.7}
            >
              <Ionicons name="log-out-outline" size={20} color={colors.error} />
              <Text style={styles.logoutText}>Keluar</Text>
            </TouchableOpacity>
          </View>

          <Text style={styles.footerText}>KaiLocate © 2026</Text>
        </ScrollView>
      </Animated.View>

      <ConfirmModal
        visible={logoutModalVisible}
        title="Keluar"
        description="Yakin ingin keluar dari KaiLocate? Temanmu tidak akan bisa melihat lokasi terbarumu."
        confirmText="Keluar"
        cancelText="Batal"
        isDestructive={true}
        isLoading={logoutLoading}
        onConfirm={handleConfirmLogout}
        onCancel={() => setLogoutModalVisible(false)}
      />
    </View>
  );
}

function getStyles(colors: ThemeColors) { 
  return StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 120,
  },
  header: {
    paddingHorizontal: Spacing.lg,
    paddingTop: 60,
    paddingBottom: Spacing.base,
  },
  headerTitle: {
    fontSize: FontSize.xxl,
    fontWeight: FontWeight.extrabold,
    color: colors.text,
  },
  profileSection: {
    alignItems: 'center',
    paddingVertical: Spacing.lg,
    marginHorizontal: Spacing.lg,
    backgroundColor: colors.surface,
    borderRadius: BorderRadius.xl,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: Spacing.lg,
  },
  avatar: {
    width: 72,
    height: 72,
    borderRadius: 36,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: Spacing.md,
    ...Shadow.glow,
  },
  avatarText: {
    color: colors.white,
    fontSize: FontSize.xl,
    fontWeight: FontWeight.extrabold,
  },
  profileName: {
    color: colors.text,
    fontSize: FontSize.lg,
    fontWeight: FontWeight.bold,
  },
  profileEmail: {
    color: colors.textMuted,
    fontSize: FontSize.sm,
    marginTop: 2,
  },
  shareCodeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.surfaceElevated,
    paddingHorizontal: Spacing.md,
    paddingVertical: 6,
    borderRadius: BorderRadius.full,
    marginTop: Spacing.md,
    borderWidth: 1,
    borderColor: colors.primary + '30',
  },
  shareCodeBadgeText: {
    color: colors.primary,
    fontSize: FontSize.sm,
    fontWeight: FontWeight.bold,
    letterSpacing: 2,
  },
  section: {
    marginHorizontal: Spacing.lg,
    marginBottom: Spacing.lg,
  },
  sectionTitle: {
    color: colors.textMuted,
    fontSize: FontSize.xs,
    fontWeight: FontWeight.semibold,
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: Spacing.md,
    marginLeft: Spacing.xs,
  },
  settingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.surface,
    borderRadius: BorderRadius.lg,
    padding: Spacing.base,
    marginBottom: Spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
  },
  settingInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  settingIcon: {
    width: 40,
    height: 40,
    borderRadius: BorderRadius.md,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: Spacing.md,
  },
  settingText: {
    flex: 1,
  },
  settingLabel: {
    color: colors.text,
    fontSize: FontSize.md,
    fontWeight: FontWeight.medium,
  },
  settingDescription: {
    color: colors.textMuted,
    fontSize: FontSize.xs,
    marginTop: 2,
  },
  settingProblem: {
    color: colors.error,
    fontSize: FontSize.xs,
    lineHeight: 16,
    marginTop: 4,
  },
  modeGroup: {
    marginBottom: Spacing.sm,
    gap: Spacing.sm,
  },
  modeOption: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: BorderRadius.lg,
    padding: Spacing.base,
    borderWidth: 1,
    borderColor: colors.border,
  },
  modeOptionActive: {
    borderColor: colors.primary,
    backgroundColor: colors.surfaceElevated,
  },
  statusDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  logoutSection: {
    marginHorizontal: Spacing.lg,
    marginTop: Spacing.sm,
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: colors.error + '15',
    borderRadius: BorderRadius.lg,
    paddingVertical: Spacing.base,
    borderWidth: 1,
    borderColor: colors.error + '30',
  },
  logoutText: {
    color: colors.error,
    fontSize: FontSize.base,
    fontWeight: FontWeight.semibold,
  },
  footerText: {
    color: colors.textMuted,
    fontSize: FontSize.xs,
    textAlign: 'center',
    marginTop: Spacing.xl,
    opacity: 0.5,
  },
});
}
