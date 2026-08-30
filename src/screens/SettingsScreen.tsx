
import { useState, useRef, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Switch,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  Animated,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import * as Clipboard from 'expo-clipboard';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  BorderRadius,
  FontSize,
  FontWeight,
  Layout,
  Spacing,
  Shadow,
} from '../constants/theme';
import { useAuth } from '../hooks/useAuth';
import { useLocation } from '../context/LocationContext';
import {
  updateLocationSharingEnabled,
  updateTrackingMode,
} from '../services/userService';
import {
  changeDisplayName,
  changeEmail,
  getLinkedProviders,
  linkGoogleAccount,
  linkPasswordAccount,
  unlinkAccountProvider,
  GOOGLE_PROVIDER_ID,
  PASSWORD_PROVIDER_ID,
} from '../services/authService';
import { getGoogleIdToken } from '../services/googleAuth';
import { DEFAULT_TRACKING_MODE } from '../services/locationTask';
import { TrackingMode, TrackingIssue } from '../types';
import { useTheme } from '../context/ThemeContext';
import { ThemeColors } from '../constants/colors';
import ConfirmModal from '../components/ConfirmModal';
import EditProfileModal from '../components/EditProfileModal';
import ChangeEmailModal from '../components/ChangeEmailModal';
import SetPasswordModal from '../components/SetPasswordModal';
import { getInitials } from '../utils/avatar';
import { getTimeAgo } from '../utils/timeAgo';

// Each of these needs the user to go and change something, so the text says
// what to do rather than only what went wrong.
const TRACKING_ISSUE_TEXT: Record<TrackingIssue, string> = {
  'services-disabled':
    'GPS di HP kamu sedang mati, jadi tidak ada lokasi yang bisa dibaca. Nyalakan lewat tombol di bawah atau panel notifikasi.',
  'permission-denied':
    'Izin lokasi "Izinkan sepanjang waktu" belum diberikan. Buka Pengaturan Android > Aplikasi > KaiLocate > Izin > Lokasi.',
  'background-restricted':
    'Android membatasi tugas latar belakang untuk aplikasi ini. Matikan penghematan baterai untuk KaiLocate.',
  'start-failed': 'Pelacakan gagal dijalankan. Coba matikan lalu nyalakan lagi Berbagi Lokasi.',
};

// Firebase reports its own reasons in English and by code; these are the ones a
// user can actually do something about.
const EMAIL_ERROR_TEXT: Record<string, string> = {
  'auth/wrong-password': 'Password salah.',
  'auth/invalid-credential': 'Password salah.',
  'auth/email-already-in-use': 'Email itu sudah dipakai akun lain.',
  'auth/invalid-email': 'Format email tidak valid.',
  'auth/requires-recent-login': 'Sesi kamu terlalu lama. Keluar lalu masuk lagi.',
  'auth/too-many-requests': 'Terlalu banyak percobaan. Coba lagi nanti.',
};

// Linking fails for reasons the user can act on; anything else is reported raw.
const LINK_ERROR_TEXT: Record<string, string> = {
  'auth/credential-already-in-use':
    'Akun Google itu sudah dipakai akun KaiLocate lain. Pakai Google yang lain, atau hapus akun tersebut dulu.',
  'auth/email-already-in-use':
    'Alamat Google itu sudah terdaftar sebagai akun KaiLocate lain.',
  'auth/provider-already-linked': 'Metode ini sudah terhubung.',
  'auth/requires-recent-login':
    'Sesi kamu terlalu lama. Keluar lalu masuk lagi sebelum mengubah metode masuk.',
  'auth/weak-password': 'Password terlalu lemah, minimal 6 karakter.',
  'auth/no-such-provider': 'Metode ini memang belum terhubung.',
};

/**
 * Pick the message to show for a failed link or unlink.
 *
 * Unmapped failures keep their Firebase code in the text instead of borrowing
 * `err.message`, whose English wording reads as if the app wrote it, and get
 * logged in full so the real cause is still recoverable.
 */
function linkErrorMessage(err: any, fallback: string): string {
  const known = LINK_ERROR_TEXT[err?.code];
  if (known) return known;

  console.error('[KaiLocate] Sign-in method change failed:', err);
  return err?.code ? `${fallback} (${err.code})` : fallback;
}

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
  const insets = useSafeAreaInsets();
  
  const { user, userProfile, signOut, refreshProfile } = useAuth();
  const {
    isTracking,
    activeMode,
    trackingIssue,
    servicesEnabled,
    lastWriteAt,
    promptEnableServices,
    stopTracking,
  } = useLocation();

  const [locationSharing, setLocationSharing] = useState(
    userProfile?.isLocationSharingEnabled ?? true
  );
  const [logoutLoading, setLogoutLoading] = useState(false);
  const [codeCopied, setCodeCopied] = useState(false);
  const [logoutModalVisible, setLogoutModalVisible] = useState(false);
  const [nameModalVisible, setNameModalVisible] = useState(false);
  const [emailModalVisible, setEmailModalVisible] = useState(false);

  const [passwordModalVisible, setPasswordModalVisible] = useState(false);
  const [linkingProvider, setLinkingProvider] = useState<string | null>(null);

  // `user.reload()` mutates the Firebase user in place, so the linked methods
  // are mirrored into state to make a change actually repaint the list.
  const [providers, setProviders] = useState(getLinkedProviders);
  useEffect(() => {
    setProviders(getLinkedProviders());
  }, [user]);

  const googleLink = providers.find((p) => p.providerId === GOOGLE_PROVIDER_ID);
  const passwordLink = providers.find((p) => p.providerId === PASSWORD_PROVIDER_ID);
  // The last remaining method has to stay, otherwise the account locks itself out.
  const canUnlink = providers.length > 1;
  const canChangeEmail = passwordLink !== undefined;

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

  const handleChangeName = async (displayName: string) => {
    await changeDisplayName(displayName);
    await refreshProfile();
    setNameModalVisible(false);
  };

  const handleChangeEmail = async (newEmail: string, currentPassword: string) => {
    try {
      await changeEmail(newEmail, currentPassword);
    } catch (err: any) {
      throw new Error(EMAIL_ERROR_TEXT[err?.code] ?? 'Gagal mengganti email.');
    }
    setEmailModalVisible(false);
    Alert.alert(
      'Cek email barumu',
      `Tautan konfirmasi dikirim ke ${newEmail}. Buka tautannya, lalu masuk lagi dengan email baru itu.`
    );
  };

  const handleEmailPress = () => {
    if (canChangeEmail) {
      setEmailModalVisible(true);
      return;
    }
    Alert.alert(
      'Email mengikuti Google',
      'Akun ini belum punya password sendiri, jadi emailnya mengikuti akun Google yang terhubung. Tambahkan password dulu di Metode Masuk.'
    );
  };

  const handleLinkGoogle = async () => {
    setLinkingProvider(GOOGLE_PROVIDER_ID);
    try {
      // Force the chooser: the user is here precisely to attach a different Gmail.
      const idToken = await getGoogleIdToken(true);
      if (!idToken) return;
      await linkGoogleAccount(idToken);
      setProviders(getLinkedProviders());
      Alert.alert('Terhubung', 'Sekarang kamu bisa masuk lewat Google juga.');
    } catch (err: any) {
      Alert.alert('Gagal', linkErrorMessage(err, 'Gagal menghubungkan Google.'));
    } finally {
      setLinkingProvider(null);
    }
  };

  const handleAddPassword = async (password: string) => {
    try {
      await linkPasswordAccount(password);
    } catch (err: any) {
      throw new Error(linkErrorMessage(err, 'Gagal menambahkan password.'));
    }
    setProviders(getLinkedProviders());
    setPasswordModalVisible(false);
    Alert.alert(
      'Password ditambahkan',
      `Kamu bisa masuk dengan ${user?.email ?? 'emailmu'} dan password itu.`
    );
  };

  const unlinkProvider = async (providerId: string) => {
    setLinkingProvider(providerId);
    try {
      await unlinkAccountProvider(providerId);
      setProviders(getLinkedProviders());
    } catch (err: any) {
      Alert.alert('Gagal', linkErrorMessage(err, 'Gagal melepas metode masuk.'));
    } finally {
      setLinkingProvider(null);
    }
  };

  const confirmUnlink = (providerId: string, label: string) => {
    Alert.alert(
      `Lepas ${label}?`,
      `Kamu tidak bisa lagi masuk lewat ${label}. Metode masuk lain tetap berfungsi.`,
      [
        { text: 'Batal', style: 'cancel' },
        {
          text: 'Lepas',
          style: 'destructive',
          onPress: () => unlinkProvider(providerId),
        },
      ]
    );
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
          <View style={[styles.header, { paddingTop: insets.top + Layout.headerTop }]}>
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

          {/* Account Settings */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Akun</Text>

            <TouchableOpacity
              style={styles.settingItem}
              activeOpacity={0.7}
              onPress={() => setNameModalVisible(true)}
            >
              <View style={styles.settingInfo}>
                <View style={[styles.settingIcon, { backgroundColor: colors.primary + '20' }]}>
                  <Ionicons name="person" size={20} color={colors.primary} />
                </View>
                <View style={styles.settingText}>
                  <Text style={styles.settingLabel}>Nama Tampilan</Text>
                  <Text style={styles.settingDescription}>
                    {userProfile?.displayName ?? 'Belum diatur'}
                  </Text>
                </View>
              </View>
              <Ionicons name="create-outline" size={20} color={colors.textMuted} />
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.settingItem}
              activeOpacity={0.7}
              onPress={handleEmailPress}
            >
              <View style={styles.settingInfo}>
                <View style={[styles.settingIcon, { backgroundColor: colors.info + '20' }]}>
                  <Ionicons name="mail" size={20} color={colors.info} />
                </View>
                <View style={styles.settingText}>
                  <Text style={styles.settingLabel}>Email</Text>
                  <Text style={styles.settingDescription}>
                    {user?.email ?? 'Tidak ada email'}
                  </Text>
                </View>
              </View>
              <Ionicons
                name={canChangeEmail ? 'create-outline' : 'information-circle-outline'}
                size={20}
                color={colors.textMuted}
              />
            </TouchableOpacity>
          </View>

          {/* Sign-in methods */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Metode Masuk</Text>

            <View style={styles.settingItem}>
              <View style={styles.settingInfo}>
                <View style={[styles.settingIcon, { backgroundColor: colors.accent + '20' }]}>
                  <Ionicons name="key" size={20} color={colors.accent} />
                </View>
                <View style={styles.settingText}>
                  <Text style={styles.settingLabel}>Email & Password</Text>
                  <Text style={styles.settingDescription}>
                    {passwordLink
                      ? passwordLink.email ?? user?.email ?? 'Terhubung'
                      : 'Belum diatur'}
                  </Text>
                </View>
              </View>
              {passwordLink ? (
                <TouchableOpacity
                  disabled={!canUnlink || linkingProvider !== null}
                  onPress={() => confirmUnlink(PASSWORD_PROVIDER_ID, 'Email & Password')}
                >
                  <Text style={[styles.linkAction, !canUnlink && styles.linkActionDisabled]}>
                    {canUnlink ? 'Lepas' : 'Satu-satunya'}
                  </Text>
                </TouchableOpacity>
              ) : (
                <TouchableOpacity
                  disabled={linkingProvider !== null}
                  onPress={() => setPasswordModalVisible(true)}
                >
                  <Text style={styles.linkAction}>Tambah</Text>
                </TouchableOpacity>
              )}
            </View>

            <View style={styles.settingItem}>
              <View style={styles.settingInfo}>
                <View style={[styles.settingIcon, { backgroundColor: colors.error + '20' }]}>
                  <Ionicons name="logo-google" size={20} color={colors.error} />
                </View>
                <View style={styles.settingText}>
                  <Text style={styles.settingLabel}>Google</Text>
                  <Text style={styles.settingDescription}>
                    {googleLink
                      ? googleLink.email ?? 'Terhubung'
                      : 'Belum terhubung'}
                  </Text>
                </View>
              </View>
              {linkingProvider === GOOGLE_PROVIDER_ID ? (
                <ActivityIndicator size="small" color={colors.primary} />
              ) : googleLink ? (
                <TouchableOpacity
                  disabled={!canUnlink || linkingProvider !== null}
                  onPress={() => confirmUnlink(GOOGLE_PROVIDER_ID, 'Google')}
                >
                  <Text style={[styles.linkAction, !canUnlink && styles.linkActionDisabled]}>
                    {canUnlink ? 'Lepas' : 'Satu-satunya'}
                  </Text>
                </TouchableOpacity>
              ) : (
                <TouchableOpacity
                  disabled={linkingProvider !== null}
                  onPress={handleLinkGoogle}
                >
                  <Text style={styles.linkAction}>Hubungkan</Text>
                </TouchableOpacity>
              )}
            </View>

            <Text style={styles.sectionNote}>
              Selama masih ada satu metode tersisa, kamu bebas melepas yang lain.
              Semua metode di sini menuju akun KaiLocate yang sama.
            </Text>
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
                  <Text style={styles.settingDescription}>
                    Terakhir dikirim:{' '}
                    {lastWriteAt ? getTimeAgo(lastWriteAt).text : 'belum pernah'}
                  </Text>
                  {servicesEnabled === false && (
                    <TouchableOpacity
                      style={styles.inlineAction}
                      onPress={promptEnableServices}
                    >
                      <Ionicons name="power" size={14} color={colors.primary} />
                      <Text style={styles.inlineActionText}>Nyalakan GPS</Text>
                    </TouchableOpacity>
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

      <EditProfileModal
        visible={nameModalVisible}
        currentName={userProfile?.displayName ?? ''}
        onCancel={() => setNameModalVisible(false)}
        onSubmit={handleChangeName}
      />

      <SetPasswordModal
        visible={passwordModalVisible}
        email={user?.email ?? ''}
        onCancel={() => setPasswordModalVisible(false)}
        onSubmit={handleAddPassword}
      />

      <ChangeEmailModal
        visible={emailModalVisible}
        currentEmail={user?.email ?? ''}
        onCancel={() => setEmailModalVisible(false)}
        onSubmit={handleChangeEmail}
      />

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
  inlineAction: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: Spacing.xs,
    marginTop: Spacing.sm,
    paddingVertical: 6,
    paddingHorizontal: Spacing.md,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
    borderColor: colors.primary + '40',
    backgroundColor: colors.primary + '15',
  },
  inlineActionText: {
    color: colors.primary,
    fontSize: FontSize.xs,
    fontWeight: FontWeight.semibold,
  },
  linkAction: {
    color: colors.primary,
    fontSize: FontSize.sm,
    fontWeight: FontWeight.semibold,
  },
  linkActionDisabled: {
    color: colors.textMuted,
  },
  sectionNote: {
    color: colors.textMuted,
    fontSize: FontSize.xs,
    lineHeight: 16,
    marginTop: Spacing.xs,
    marginLeft: Spacing.xs,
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
