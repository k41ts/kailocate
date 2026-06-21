// ===========================
// Friends Screen - Liquid Glass Redesign
// ===========================

import React, { useState, useRef, useEffect } from 'react';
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
import { BorderRadius, FontSize, FontWeight, Spacing, Shadow } from '../constants/theme';
import { useAuth } from '../hooks/useAuth';
import { useFriends } from '../hooks/useFriends';
import FriendCard from '../components/FriendCard';
import InputField from '../components/InputField';
import GradientButton from '../components/GradientButton';

export default function FriendsScreen() {
  const { colors, isDark } = useTheme();
  const styles = getStyles(colors);
  const { userProfile } = useAuth();
  const { friends, loading, addFriendByCode, removeFriend, refreshFriends } = useFriends();

  const [friendCode, setFriendCode] = useState('');
  const [addLoading, setAddLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [codeCopied, setCodeCopied] = useState(false);
  const [dialogVisible, setDialogVisible] = useState(false);
  const [dialogConfig, setDialogConfig] = useState({ title: '', message: '', type: 'success' });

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
      setDialogConfig({ title: 'Berhasil! 🎉', message: `${name} berhasil ditambahkan sebagai teman!`, type: 'success' });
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
        colors={['#100B29', '#1A1448', '#0F172A', '#020617']}
        locations={[0, 0.4, 0.8, 1]}
        style={StyleSheet.absoluteFill}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      />
      
      {/* Decorative Orbs for Glass Reflection */}
      <View style={[styles.orb, { top: -50, left: -50, backgroundColor: 'rgba(124, 58, 237, 0.4)' }]} />
      <View style={[styles.orb, { top: 200, right: -100, backgroundColor: 'rgba(56, 189, 248, 0.25)', width: 300, height: 300 }]} />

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
            colors={['rgba(255,255,255,0.15)', 'rgba(255,255,255,0.02)']}
            style={styles.shareCodeCard}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
          >
            <View style={styles.shareCodeHeader}>
              <Ionicons name="qr-code-outline" size={20} color="#38BDF8" />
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
                  color={codeCopied ? '#4ADE80' : '#E2E8F0'}
                />
                <Text style={[styles.copyText, codeCopied && { color: '#4ADE80' }]}>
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
              title="Tambah"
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
              tintColor="#38BDF8"
              colors={['#38BDF8']}
            />
          }
          contentContainerStyle={styles.listContent}
          renderItem={({ item }) => (
            <FriendCard
              friend={item}
              onRemove={handleRemoveFriend}
            />
          )}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <View style={styles.emptyIconGlass}>
                <Ionicons name="people-outline" size={48} color="#94A3B8" />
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
          <LinearGradient
            colors={['rgba(15,23,42,0.9)', 'rgba(2,6,23,0.95)']}
            style={StyleSheet.absoluteFill}
          />
          <LinearGradient
            colors={['rgba(255,255,255,0.1)', 'rgba(255,255,255,0.02)']}
            style={styles.dialogGlass}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
          >
            <View style={styles.dialogIconContainer}>
              <Ionicons 
                name={dialogConfig.type === 'success' ? 'checkmark-circle' : 'close-circle'} 
                size={56} 
                color={dialogConfig.type === 'success' ? '#4ADE80' : '#F87171'} 
              />
            </View>
            <Text style={styles.dialogTitle}>{dialogConfig.title}</Text>
            <Text style={styles.dialogMessage}>{dialogConfig.message}</Text>
            <TouchableOpacity style={styles.dialogButton} onPress={() => setDialogVisible(false)}>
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
    backgroundColor: '#0F172A',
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
    color: '#FFFFFF',
    letterSpacing: 0.5,
  },
  headerSubtitle: {
    fontSize: FontSize.base,
    color: '#94A3B8',
    marginTop: 4,
    fontWeight: '500',
  },
  highlightText: {
    color: '#38BDF8',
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
    borderColor: 'rgba(255,255,255,0.2)',
    borderTopColor: 'rgba(255,255,255,0.4)',
    borderLeftColor: 'rgba(255,255,255,0.3)',
  },
  shareCodeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: Spacing.md,
  },
  shareCodeLabel: {
    color: '#E2E8F0',
    fontSize: FontSize.sm,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  shareCodeInner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(0,0,0,0.2)',
    borderRadius: BorderRadius.lg,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.05)',
  },
  shareCodeText: {
    fontSize: 28,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: 8,
    textShadowColor: 'rgba(56, 189, 248, 0.5)',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 10,
  },
  copyButtonGlass: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255,255,255,0.1)',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.15)',
  },
  copyText: {
    color: '#E2E8F0',
    fontSize: FontSize.xs,
    fontWeight: 'bold',
  },
  addSection: {
    paddingHorizontal: Spacing.lg,
    marginBottom: Spacing.md,
  },
  addTitle: {
    color: '#F8FAFC',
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
    paddingBottom: 250, // Massive padding to completely avoid tab bar overlap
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
    backgroundColor: 'rgba(255,255,255,0.05)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: Spacing.lg,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  emptyTitle: {
    color: '#F8FAFC',
    fontSize: FontSize.lg,
    fontWeight: 'bold',
    marginBottom: Spacing.sm,
  },
  emptyText: {
    color: '#94A3B8',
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
    borderColor: 'rgba(255,255,255,0.2)',
    borderTopColor: 'rgba(255,255,255,0.4)',
    borderLeftColor: 'rgba(255,255,255,0.3)',
    ...Shadow.glow,
  },
  dialogIconContainer: {
    marginBottom: Spacing.lg,
    backgroundColor: 'rgba(255,255,255,0.05)',
    padding: 16,
    borderRadius: 100,
  },
  dialogTitle: {
    fontSize: 22,
    fontWeight: '900',
    color: '#FFFFFF',
    marginBottom: Spacing.sm,
    textAlign: 'center',
  },
  dialogMessage: {
    fontSize: FontSize.base,
    color: '#CBD5E1',
    textAlign: 'center',
    marginBottom: Spacing.xl,
    lineHeight: 22,
  },
  dialogButton: {
    backgroundColor: 'rgba(255,255,255,0.15)',
    paddingVertical: 12,
    paddingHorizontal: 32,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.25)',
  },
  dialogButtonText: {
    color: '#FFFFFF',
    fontSize: FontSize.md,
    fontWeight: 'bold',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
});
}
