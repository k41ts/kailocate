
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
  Modal,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import { useTheme } from '../context/ThemeContext';
import { ThemeColors } from '../constants/colors';
import { BorderRadius, FontSize, Spacing, Shadow } from '../constants/theme';
import { useAuth } from '../hooks/useAuth';
import { useFriends } from '../hooks/useFriends';
import FriendCard from '../components/FriendCard';
import InputField from '../components/InputField';
import GradientButton from '../components/GradientButton';
import { getAvatarColor, getInitials } from '../utils/avatar';

type DialogType = 'success' | 'error';

export default function FriendsScreen() {
  const { colors } = useTheme();
  const styles = getStyles(colors);
  const { userProfile } = useAuth();
  const {
    friends,
    requests,
    addFriendByCode,
    acceptRequest,
    declineRequest,
    removeFriend,
    refreshFriends,
  } = useFriends();

  const [friendCode, setFriendCode] = useState('');
  const [addLoading, setAddLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [codeCopied, setCodeCopied] = useState(false);
  const [dialogVisible, setDialogVisible] = useState(false);
  const [dialogConfig, setDialogConfig] = useState<{
    title: string;
    message: string;
    type: DialogType;
  }>({ title: '', message: '', type: 'success' });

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
        type: 'success',
      });
      setDialogVisible(true);
      setFriendCode('');
    } catch (err: any) {
      setDialogConfig({ title: 'Gagal', message: err.message, type: 'error' });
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
        <View style={styles.header}>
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
                  <LinearGradient
                    key={request.fromUid}
                    colors={colors.gradientSurface}
                    style={styles.requestCard}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                  >
                    <View
                      style={[
                        styles.requestAvatar,
                        { backgroundColor: getAvatarColor(request.fromUid) },
                      ]}
                    >
                      <Text style={styles.requestAvatarText}>
                        {getInitials(request.fromDisplayName)}
                      </Text>
                    </View>
                    <Text style={styles.requestName} numberOfLines={1}>
                      {request.fromDisplayName}
                    </Text>
                    <TouchableOpacity
                      style={styles.declineButton}
                      onPress={() => handleDecline(request.fromUid)}
                    >
                      <Ionicons name="close" size={20} color={colors.error} />
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.acceptButton}
                      onPress={() => handleAccept(request.fromUid)}
                    >
                      <Ionicons name="checkmark" size={20} color={colors.white} />
                    </TouchableOpacity>
                  </LinearGradient>
                ))}
              </View>
            ) : null
          }
          renderItem={({ item }) => (
            <FriendCard friend={item} onRemove={handleRemoveFriend} />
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

      {/* Custom Liquid Glass Dialog */}
      <Modal transparent visible={dialogVisible} animationType="fade">
        <View style={styles.modalOverlay}>
          <LinearGradient colors={colors.gradientOverlay} style={StyleSheet.absoluteFill} />
          <LinearGradient
            colors={colors.gradientSurface}
            style={styles.dialogGlass}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
          >
            <View style={styles.dialogIconContainer}>
              <Ionicons
                name={dialogConfig.type === 'success' ? 'checkmark-circle' : 'close-circle'}
                size={56}
                color={dialogConfig.type === 'success' ? colors.success : colors.error}
              />
            </View>
            <Text style={styles.dialogTitle}>{dialogConfig.title}</Text>
            <Text style={styles.dialogMessage}>{dialogConfig.message}</Text>
            <TouchableOpacity
              style={styles.dialogButton}
              onPress={() => setDialogVisible(false)}
            >
              <Text style={styles.dialogButtonText}>Tutup</Text>
            </TouchableOpacity>
          </LinearGradient>
        </View>
      </Modal>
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
      paddingHorizontal: Spacing.xl,
      paddingTop: 65,
      paddingBottom: Spacing.lg,
    },
    headerTitle: {
      fontSize: 32,
      fontWeight: '900',
      color: colors.text,
      letterSpacing: 0.5,
    },
    headerSubtitle: {
      fontSize: FontSize.base,
      color: colors.textMuted,
      marginTop: 4,
      fontWeight: '500',
    },
    highlightText: {
      color: colors.primary,
      fontWeight: 'bold',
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
      fontWeight: '600',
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
      fontSize: 28,
      fontWeight: '900',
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
      fontWeight: 'bold',
    },
    addSection: {
      paddingHorizontal: Spacing.lg,
      marginBottom: Spacing.md,
    },
    addTitle: {
      color: colors.text,
      fontSize: FontSize.base,
      fontWeight: '700',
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
      fontWeight: '700',
      marginBottom: Spacing.sm,
      marginLeft: 4,
    },
    requestCard: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.sm,
      borderRadius: 20,
      padding: Spacing.md,
      marginBottom: Spacing.sm,
      borderWidth: 1,
      borderColor: colors.glassBorder,
      borderTopColor: colors.glassBorderTop,
      borderLeftColor: colors.glassBorderLeft,
    },
    requestAvatar: {
      width: 44,
      height: 44,
      borderRadius: 22,
      justifyContent: 'center',
      alignItems: 'center',
    },
    requestAvatarText: {
      color: colors.white,
      fontSize: FontSize.md,
      fontWeight: 'bold',
    },
    requestName: {
      flex: 1,
      color: colors.text,
      fontSize: FontSize.md,
      fontWeight: '600',
    },
    declineButton: {
      width: 40,
      height: 40,
      borderRadius: 20,
      justifyContent: 'center',
      alignItems: 'center',
      backgroundColor: colors.error + '1A',
      borderWidth: 1,
      borderColor: colors.error + '33',
    },
    acceptButton: {
      width: 40,
      height: 40,
      borderRadius: 20,
      justifyContent: 'center',
      alignItems: 'center',
      backgroundColor: colors.primary,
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
      fontWeight: 'bold',
      marginBottom: Spacing.sm,
    },
    emptyText: {
      color: colors.textMuted,
      fontSize: FontSize.sm,
      textAlign: 'center',
      lineHeight: 20,
    },
    modalOverlay: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      paddingHorizontal: Spacing.xl,
    },
    dialogGlass: {
      width: '100%',
      borderRadius: 24,
      padding: Spacing.xxl,
      alignItems: 'center',
      borderWidth: 1,
      borderColor: colors.glassBorder,
      borderTopColor: colors.glassBorderTop,
      borderLeftColor: colors.glassBorderLeft,
      ...Shadow.glow,
    },
    dialogIconContainer: {
      marginBottom: Spacing.lg,
      backgroundColor: colors.glassFill,
      padding: 16,
      borderRadius: 100,
    },
    dialogTitle: {
      fontSize: 22,
      fontWeight: '900',
      color: colors.text,
      marginBottom: Spacing.sm,
      textAlign: 'center',
    },
    dialogMessage: {
      fontSize: FontSize.base,
      color: colors.textSecondary,
      textAlign: 'center',
      marginBottom: Spacing.xl,
      lineHeight: 22,
    },
    dialogButton: {
      backgroundColor: colors.glassFill,
      paddingVertical: 12,
      paddingHorizontal: 32,
      borderRadius: BorderRadius.full,
      borderWidth: 1,
      borderColor: colors.glassBorder,
    },
    dialogButtonText: {
      color: colors.text,
      fontSize: FontSize.md,
      fontWeight: 'bold',
      textTransform: 'uppercase',
      letterSpacing: 1,
    },
  });
}
