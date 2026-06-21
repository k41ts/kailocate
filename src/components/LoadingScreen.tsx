// ===========================
// Loading Screen Component
// ===========================

import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated, Easing, Image } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { ThemeColors } from '../constants/colors';
import { FontSize, FontWeight } from '../constants/theme';

export default function LoadingScreen() {
  const { colors, isDark } = useTheme();
  const styles = getStyles(colors);
  const pulseAnim = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    // Premium breathing animation
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.08,
          duration: 1500,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 1500,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    ).start();
  }, []);

  return (
    <LinearGradient
      colors={isDark ? [colors.background, '#12122A'] : ['#FFFFFF', '#F1F5F9']}
      style={styles.container}
    >
      <Animated.View
        style={[
          styles.iconWrapper,
          {
            transform: [{ scale: pulseAnim }],
          },
        ]}
      >
        <Image 
          source={require('../../assets/icon.png')} 
          style={styles.logoImage} 
          resizeMode="contain" 
        />
      </Animated.View>
      <Text style={styles.title}>KaiLocate</Text>
      <Text style={styles.subtitle}>Memuat...</Text>
    </LinearGradient>
  );
}

function getStyles(colors: ThemeColors) {
  return StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  iconWrapper: {
    marginBottom: 32,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 10,
  },
  logoImage: {
    width: 120,
    height: 120,
    borderRadius: 24,
  },
  title: {
    fontSize: FontSize.xxl,
    fontWeight: FontWeight.extrabold,
    color: colors.text,
    letterSpacing: 1,
  },
  subtitle: {
    fontSize: FontSize.md,
    color: colors.textMuted,
    marginTop: 8,
  },
});
}
