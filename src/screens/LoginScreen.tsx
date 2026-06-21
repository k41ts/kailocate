// ===========================
// Login Screen
// ===========================

import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  TouchableOpacity,
  Animated,
  Easing,
  Alert,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useTheme } from '../context/ThemeContext';
import { ThemeColors } from '../constants/colors';
import { BorderRadius, FontSize, FontWeight, Spacing, Shadow } from '../constants/theme';
import { AuthStackParamList } from '../types';
import { useAuth } from '../hooks/useAuth';
import { signInWithGoogleCredential } from '../services/authService';
import { GoogleSignin, statusCodes } from '@react-native-google-signin/google-signin';
import InputField from '../components/InputField';
import GradientButton from '../components/GradientButton';

type LoginScreenProps = {
  navigation: NativeStackNavigationProp<AuthStackParamList, 'Login'>;
};

// Konfigurasi Google Sign-In (Pastikan Anda memasukkan Web Client ID yang valid di bawah ini)
GoogleSignin.configure({
  webClientId: '881496847703-mt9q7u9eh1e72pp6t77e2teo3njv1kb7.apps.googleusercontent.com', 
});

export default function LoginScreen({ navigation }: LoginScreenProps) {
  const { colors, isDark } = useTheme();
  const styles = getStyles(colors);
  const { signIn, resetPassword } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [resetLoading, setResetLoading] = useState(false);
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});

  // Animations
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(40)).current;
  const iconPulse = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    // Entrance animation
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 800,
        easing: Easing.out(Easing.back(1.2)),
        useNativeDriver: true,
      }),
    ]).start();

    // Icon pulse loop
    Animated.loop(
      Animated.sequence([
        Animated.timing(iconPulse, {
          toValue: 1.1,
          duration: 1500,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(iconPulse, {
          toValue: 1,
          duration: 1500,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    ).start();
  }, []);

  const validate = (): boolean => {
    const newErrors: { email?: string; password?: string } = {};
    if (!email.trim()) newErrors.email = 'Email wajib diisi';
    else if (!/\S+@\S+\.\S+/.test(email)) newErrors.email = 'Format email tidak valid';
    if (!password) newErrors.password = 'Password wajib diisi';
    else if (password.length < 6) newErrors.password = 'Password minimal 6 karakter';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleLogin = async () => {
    if (!validate()) return;
    setLoading(true);
    try {
      await signIn(email.trim(), password);
    } catch (err: any) {
      const message =
        err.code === 'auth/user-not-found' || err.code === 'auth/wrong-password' || err.code === 'auth/invalid-credential'
          ? 'Email atau password salah'
          : err.code === 'auth/invalid-email'
          ? 'Format email tidak valid'
          : err.code === 'auth/too-many-requests'
          ? 'Terlalu banyak percobaan. Coba lagi nanti.'
          : 'Login gagal. Silakan coba lagi.';
      Alert.alert('Login Gagal', message);
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async () => {
    if (!email.trim()) {
      Alert.alert('Info', 'Masukkan email kamu terlebih dahulu untuk mereset password.');
      return;
    }
    setResetLoading(true);
    try {
      await resetPassword(email.trim());
      Alert.alert('Berhasil', 'Email reset password telah dikirim. Silakan cek inbox/spam kamu.');
    } catch (err: any) {
      Alert.alert('Gagal', err.message || 'Gagal mengirim email reset password.');
    } finally {
      setResetLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    try {
      setLoading(true);
      await GoogleSignin.hasPlayServices();
      const userInfo = await GoogleSignin.signIn();
      
      if (userInfo.data && userInfo.data.idToken) {
        await signInWithGoogleCredential(userInfo.data.idToken);
        await refreshProfile();
      } else {
        throw new Error('No ID token present!');
      }
    } catch (error: any) {
      if (error.code === statusCodes.SIGN_IN_CANCELLED) {
        // user cancelled the login flow
      } else if (error.code === statusCodes.IN_PROGRESS) {
        // operation (e.g. sign in) is in progress already
      } else if (error.code === statusCodes.PLAY_SERVICES_NOT_AVAILABLE) {
        Alert.alert('Gagal', 'Google Play Services tidak tersedia.');
      } else {
        Alert.alert('Gagal', error.message || 'Google Sign-In gagal.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <LinearGradient
      colors={[colors.background, '#0A0A1A', '#12122E']}
      style={styles.container}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardView}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Logo Section */}
          <Animated.View
            style={[
              styles.logoSection,
              {
                opacity: fadeAnim,
                transform: [{ translateY: slideAnim }],
              },
            ]}
          >
            <Animated.View
              style={[
                styles.iconWrapper,
                { transform: [{ scale: iconPulse }] },
              ]}
            >
              <LinearGradient
                colors={[colors.primary, colors.secondary]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.iconGradient}
              >
                <Ionicons name="locate" size={40} color={colors.white} />
              </LinearGradient>
            </Animated.View>
            <Text style={styles.appName}>KaiLocate</Text>
            <Text style={styles.tagline}>Bagikan lokasimu, tetap terhubung</Text>
          </Animated.View>

          {/* Form Section */}
          <Animated.View
            style={[
              styles.formSection,
              {
                opacity: fadeAnim,
                transform: [{ translateY: slideAnim }],
              },
            ]}
          >
            <View style={styles.formCard}>
              <Text style={styles.formTitle}>Masuk</Text>
              <Text style={styles.formSubtitle}>
                Masuk ke akun KaiLocate kamu
              </Text>

              <InputField
                label="Email"
                icon="mail-outline"
                placeholder="nama@email.com"
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                error={errors.email}
              />

              <InputField
                label="Password"
                icon="lock-closed-outline"
                placeholder="Masukkan password"
                value={password}
                onChangeText={setPassword}
                isPassword
                error={errors.password}
              />

              <TouchableOpacity 
                style={styles.forgotPasswordLink} 
                onPress={handleForgotPassword}
                disabled={resetLoading}
              >
                <Text style={styles.forgotPasswordText}>
                  {resetLoading ? 'Mengirim...' : 'Lupa Password?'}
                </Text>
              </TouchableOpacity>

              <GradientButton
                title="Masuk"
                onPress={handleLogin}
                loading={loading}
                style={styles.loginButton}
              />

              <View style={styles.dividerContainer}>
                <View style={styles.dividerLine} />
                <Text style={styles.dividerText}>ATAU</Text>
                <View style={styles.dividerLine} />
              </View>

              <TouchableOpacity style={styles.googleButton} onPress={handleGoogleSignIn}>
                <Ionicons name="logo-google" size={20} color={colors.text} />
                <Text style={styles.googleButtonText}>Lanjutkan dengan Google</Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => navigation.navigate('Register')}
                style={styles.registerLink}
              >
                <Text style={styles.registerText}>
                  Belum punya akun?{' '}
                  <Text style={styles.registerTextBold}>Daftar</Text>
                </Text>
              </TouchableOpacity>
            </View>
          </Animated.View>
        </ScrollView>
      </KeyboardAvoidingView>
    </LinearGradient>
  );
}

function getStyles(colors: ThemeColors) {
  return StyleSheet.create({
  container: {
    flex: 1,
  },
  keyboardView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.xxl,
  },
  logoSection: {
    alignItems: 'center',
    marginBottom: Spacing.xl,
  },
  iconWrapper: {
    marginBottom: Spacing.base,
  },
  iconGradient: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
    ...Shadow.glow,
  },
  appName: {
    fontSize: FontSize.xxxl,
    fontWeight: FontWeight.extrabold,
    color: colors.text,
    letterSpacing: 2,
  },
  tagline: {
    fontSize: FontSize.md,
    color: colors.textMuted,
    marginTop: Spacing.xs,
  },
  formSection: {
    width: '100%',
  },
  formCard: {
    backgroundColor: `${colors.surface}CC`,
    borderRadius: BorderRadius.xl,
    padding: Spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    ...Shadow.lg,
  },
  formTitle: {
    fontSize: FontSize.xl,
    fontWeight: FontWeight.bold,
    color: colors.text,
    marginBottom: Spacing.xs,
  },
  formSubtitle: {
    fontSize: FontSize.md,
    color: colors.textMuted,
    marginBottom: Spacing.lg,
  },
  forgotPasswordLink: {
    alignSelf: 'flex-end',
    marginBottom: Spacing.sm,
  },
  forgotPasswordText: {
    color: colors.primary,
    fontSize: FontSize.sm,
    fontWeight: FontWeight.medium,
  },
  loginButton: {
    marginTop: Spacing.sm,
  },
  dividerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: Spacing.lg,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: colors.border,
  },
  dividerText: {
    color: colors.textMuted,
    paddingHorizontal: Spacing.md,
    fontSize: FontSize.xs,
    fontWeight: FontWeight.bold,
  },
  googleButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.md,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    gap: Spacing.sm,
  },
  googleButtonText: {
    color: colors.text,
    fontSize: FontSize.md,
    fontWeight: FontWeight.semibold,
  },
  registerLink: {
    alignItems: 'center',
    marginTop: Spacing.lg,
    paddingVertical: Spacing.sm,
  },
  registerText: {
    color: colors.textMuted,
    fontSize: FontSize.md,
  },
  registerTextBold: {
    color: colors.primary,
    fontWeight: FontWeight.bold,
  },
});
}
