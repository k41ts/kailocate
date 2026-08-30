
import { useState, useRef, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Alert,
  Animated,
  RefreshControl,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import { useTheme } from '../context/ThemeContext';
import { ThemeColors } from '../constants/colors';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BorderRadius, FontSize, FontWeight, Layout, Spacing } from '../constants/theme';
import { useAuth } from '../hooks/useAuth';
import { useFriends } from '../hooks/useFriends';
import FriendCard from '../components/FriendCard';
import InputField from '../components/InputField';
import GradientButton from '../components/GradientButton';
import RenameFriendModal from '../components/RenameFriendModal';
import AlertModal, { AlertTone } from '../components/AlertModal';
import FriendRequestCard from '../components/FriendRequestCard';
import { FriendWithDetails } from '../types';


export default function FriendsScreen() {
  const { colors } = useTheme();
  const styles = getStyles(colors);
  const insets = useSafeAreaInsets();
  const { userProfile } = useAuth();
  const {
    friends,
    requests,
    addFriendByCode,
    acceptRequest,
    declineRequest,
    removeFriend,
    renameFriend,
    refreshFriends,
  } = useFriends();

  const [friendCode, setFriendCode] = useState('');
  const [addLoading, setAddLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [codeCopied, setCodeCopied] = useState(false);
  const [renameTarget, setRenameTarget] = useState<FriendWithDetails | null>(null);
  const [dialogVisible, setDialogVisible] = useState(false);
  const [dialogConfig, setDialogConfig] = useState<{
    title: string;
    message: string;
    tone: AlertTone;
  }>({ title: '', message: '', tone: 'success' });

  // Animations
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 800,
      useNativeDriver: true,
    }).start();
  }, []);

  const copyShareCode = async () => {
    if (userProfile?.shareCode) {
      await Clipboard.setStringAsync(userProfile.shareCode);
      setCodeCopied(true);
      setTimeout(() => setCodeCopied(false), 2000);
    }
  };

  const handleAddFriend = async () => {
    if (!friendCode.trim()) return;
    setAddLoading(true);
    try {
      const name = await addFriendByCode(friendCode);
      setDialogConfig({
        title: 'Terkirim! 🎉',
        message: `Permintaan pertemanan dikirim ke ${name}. Kamu bisa melihat lokasinya setelah permintaan diterima.`,
        tone: 'success',
      });
      setDialogVisible(true);
      setFriendCode('');
    } catch (err: any) {
      setDialogConfig({ title: 'Gagal', message: err.message, tone: 'error' });
      setDialogVisible(true);
    } finally {
      setAddLoading(false);
    }
  };

  const handleRemoveFriend = async (uid: string) => {
    try {
      await removeFriend(uid);
    } catch {
      Alert.alert('Gagal', 'Gagal menghapus teman');
    }
  };

  const submitRename = async (nickname: string) => {
    if (!renameTarget) return;
    try {
      await renameFriend(renameTarget.uid, nickname);
      setRenameTarget(null);
    } catch {
      Alert.alert('Gagal', 'Gagal mengubah nama teman');
    }
  };

  const handleAccept = async (fromUid: string) => {
    try {
      await acceptRequest(fromUid);
    } catch {
      Alert.alert('Gagal', 'Gagal menerima permintaan');
    }
  };

  const handleDecline = async (fromUid: string) => {
    try {
      await declineRequest(fromUid);
    } catch {
      Alert.alert('Gagal', 'Gagal menolak permintaan');
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    refreshFriends();
    setRefreshing(false);
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      {/* Liquid Glass Dynamic Background */}
      <LinearGradient
        colors={colors.gradientScreen}
        locations={[0, 0.4, 0.8, 1]}
        style={StyleSheet.absoluteFill}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      />

      {/* Decorative Orbs for Glass Reflection */}
      <View style={[styles.orb, { top: -50, left: -50, backgroundColor: colors.orbPrimary }]} />
      <View
        style={[
          styles.orb,
          { top: 200, right: -100, backgroundColor: colors.orbSecondary, width: 300, height: 300 },
        ]}
      />

      <Animated.View style={[styles.content, { opacity: fadeAnim }]}>
        {/* Header */}
        <View style={[styles.header, { paddingTop: insets.top + Layout.headerTop }]}>
          <Text style={styles.headerTitle}>Teman</Text>
          <Text style={styles.headerSubtitle}>
            <Text style={styles.highlightText}>{friends.length}</Text> teman terhubung
          </Text>
        </View>

        {/* My Share Code Section - Glass Card */}
        <View style={styles.shareCodeWrapper}>
          <LinearGradient
            colors={colors.gradientSurface}
            style={styles.shareCodeCard}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
          >
            <View style={styles.shareCodeHeader}>
              <Ionicons name="qr-code-outline" size={20} color={colors.primary} />
              <Text style={styles.shareCodeLabel}>Kode Berbagi Kamu</Text>
            </View>
            <View style={styles.shareCodeInner}>
              <Text style={styles.shareCodeText}>
                {userProfile?.shareCode ?? '------'}
              </Text>
              <TouchableOpacity onPress={copyShareCode} style={styles.copyButtonGlass}>
                <Ionicons
                  name={codeCopied ? 'checkmark-circle' : 'copy-outline'}
                  size={18}
                  color={codeCopied ? colors.success : colors.textSecondary}
                />
                <Text style={[styles.copyText, codeCopied && { color: colors.success }]}>
                  {codeCopied ? 'Tersalin' : 'Salin'}
                </Text>
              </TouchableOpacity>
            </View>
          </LinearGradient>
        </View>

        {/* Add Friend Section */}
        <View style={styles.addSection}>
          <Text style={styles.addTitle}>Tambahkan Teman Baru</Text>
          <View style={styles.addRow}>
            <View style={styles.addInput}>
              <InputField
                icon="key-outline"
                placeholder="Kode teman..."
                value={friendCode}
                onChangeText={(text) => setFriendCode(text.toUpperCase())}
                autoCapitalize="characters"
                maxLength={6}
              />
            </View>
            <GradientButton
              title="Kirim"
              onPress={handleAddFriend}
              loading={addLoading}
              disabled={friendCode.trim().length !== 6}
              size="md"
              style={styles.addButton}
            />
          </View>
        </View>

        {/* Friend List */}
        <FlatList
          data={friends}
          keyExtractor={(item) => item.uid}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={colors.primary}
              colors={[colors.primary]}
            />
          }
          contentContainerStyle={styles.listContent}
          ListHeaderComponent={
            requests.length > 0 ? (
              <View style={styles.requestSection}>
                <Text style={styles.requestTitle}>
                  Permintaan Masuk ({requests.length})
                </Text>
                {requests.map((request) => (
                  <FriendRequestCard
                    key={request.fromUid}
                    request={request}
                    onAccept={handleAccept}
                    onDecline={handleDecline}
                  />
                ))}
              </View>
            ) : null
          }
          renderItem={({ item }) => (
            <FriendCard
              friend={item}
              onRemove={handleRemoveFriend}
              onRename={setRenameTarget}
            />
          )}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <View style={styles.emptyIconGlass}>
                <Ionicons name="people-outline" size={48} color={colors.textMuted} />
              </View>
              <Text style={styles.emptyTitle}>Belum ada teman</Text>
              <Text style={styles.emptyText}>
                Minta kode dari temanmu dan masukkan di atas untuk mulai memantau lokasinya.
              </Text>
            </View>
          }
        />
      </Animated.View>

      <RenameFriendModal
        friend={renameTarget}
        onCancel={() => setRenameTarget(null)}
        onSubmit={submitRename}
      />

      <AlertModal
        visible={dialogVisible}
        title={dialogConfig.title}
        message={dialogConfig.message}
        tone={dialogConfig.tone}
        onClose={() => setDialogVisible(false)}
      />
    </KeyboardAvoidingView>
  );
}

function getStyles(colors: ThemeColors) {
  return StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
    },
    orb: {
      position: 'absolute',
      width: 250,
      height: 250,
      borderRadius: 125,
      opacity: 0.5,
    },
    content: {
      flex: 1,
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
    headerSubtitle: {
      fontSize: FontSize.md,
      color: colors.textMuted,
      marginTop: 4,
      fontWeight: FontWeight.medium,
    },
    highlightText: {
      color: colors.primary,
      fontWeight: FontWeight.bold,
    },
    shareCodeWrapper: {
      marginHorizontal: Spacing.lg,
      marginBottom: Spacing.xl,
      borderRadius: BorderRadius.xl,
    },
    shareCodeCard: {
      borderRadius: BorderRadius.xl,
      padding: Spacing.lg,
      borderWidth: 1,
      borderColor: colors.glassBorder,
      borderTopColor: colors.glassBorderTop,
      borderLeftColor: colors.glassBorderLeft,
    },
    shareCodeHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      marginBottom: Spacing.md,
    },
    shareCodeLabel: {
      color: colors.textSecondary,
      fontSize: FontSize.sm,
      fontWeight: FontWeight.semibold,
      textTransform: 'uppercase',
      letterSpacing: 1,
    },
    shareCodeInner: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      backgroundColor: colors.glassInset,
      borderRadius: BorderRadius.lg,
      paddingHorizontal: Spacing.lg,
      paddingVertical: Spacing.md,
      borderWidth: 1,
      borderColor: colors.divider,
    },
    shareCodeText: {
      fontSize: FontSize.xxl,
      fontWeight: FontWeight.extrabold,
      color: colors.text,
      letterSpacing: 8,
      textShadowColor: colors.primary + '80',
      textShadowOffset: { width: 0, height: 0 },
      textShadowRadius: 10,
    },
    copyButtonGlass: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      backgroundColor: colors.glassFill,
      paddingVertical: 6,
      paddingHorizontal: 12,
      borderRadius: BorderRadius.full,
      borderWidth: 1,
      borderColor: colors.glassBorder,
    },
    copyText: {
      color: colors.textSecondary,
      fontSize: FontSize.xs,
      fontWeight: FontWeight.bold,
    },
    addSection: {
      paddingHorizontal: Spacing.lg,
      marginBottom: Spacing.md,
    },
    addTitle: {
      color: colors.text,
      fontSize: FontSize.base,
      fontWeight: FontWeight.bold,
      marginBottom: Spacing.sm,
      marginLeft: 4,
    },
    addRow: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: Spacing.sm,
    },
    addInput: {
      flex: 1,
    },
    addButton: {
      marginTop: 0,
      borderRadius: BorderRadius.lg,
    },
    listContent: {
      paddingHorizontal: Spacing.lg,
      paddingTop: Spacing.md,
      paddingBottom: 250, // Clears the floating tab bar
    },
    requestSection: {
      marginBottom: Spacing.lg,
    },
    requestTitle: {
      color: colors.text,
      fontSize: FontSize.base,
      fontWeight: FontWeight.bold,
      marginBottom: Spacing.sm,
      marginLeft: 4,
    },
    emptyContainer: {
      alignItems: 'center',
      paddingVertical: Spacing.xxxl,
      paddingHorizontal: Spacing.xl,
    },
    emptyIconGlass: {
      width: 96,
      height: 96,
      borderRadius: 48,
      backgroundColor: colors.glassFill,
      justifyContent: 'center',
      alignItems: 'center',
      marginBottom: Spacing.lg,
      borderWidth: 1,
      borderColor: colors.glassBorder,
    },
    emptyTitle: {
      color: colors.text,
      fontSize: FontSize.lg,
      fontWeight: FontWeight.bold,
      marginBottom: Spacing.sm,
    },
    emptyText: {
      color: colors.textMuted,
      fontSize: FontSize.sm,
      textAlign: 'center',
      lineHeight: 20,
    },
  });
}
