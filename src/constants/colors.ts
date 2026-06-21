// ===========================
// KaiLocate Color Palette
// ===========================

const Colors = {
  // Primary brand colors
  primary: '#6C63FF',
  primaryLight: '#8B83FF',
  primaryDark: '#4A42D4',

  // Secondary accent
  secondary: '#00D2FF',
  secondaryLight: '#33DDFF',
  secondaryDark: '#00A3CC',

  // Accent / alerts
  accent: '#FF6B6B',

  // Backgrounds
  background: '#0F0F1A',
  surface: '#1A1A2E',
  surfaceElevated: '#16213E',
  surfaceLight: '#222244',

  // Text
  text: '#EAEAEA',
  textSecondary: '#B0B0C0',
  textMuted: '#8E8E9A',
  textInverse: '#0F0F1A',

  // Status colors
  success: '#00E676',
  warning: '#FFD600',
  error: '#FF5252',
  info: '#448AFF',

  // Battery colors
  batteryHigh: '#00E676',
  batteryMedium: '#FFD600',
  batteryLow: '#FF5252',

  // Last seen colors
  lastSeenRecent: '#00E676',    // < 5 min
  lastSeenMedium: '#FFD600',    // < 30 min
  lastSeenOld: '#FF9800',       // < 2 hours
  lastSeenVeryOld: '#FF5252',   // > 2 hours

  // Gradients
  gradientPrimary: ['#6C63FF', '#00D2FF'] as const,
  gradientDark: ['#0F0F1A', '#1A1A2E'] as const,
  gradientAccent: ['#FF6B6B', '#FF8E53'] as const,
  gradientSurface: ['#1A1A2E', '#16213E'] as const,

  // Misc
  border: '#2A2A4A',
  divider: '#252545',
  overlay: 'rgba(0, 0, 0, 0.6)',
  transparent: 'transparent',
  white: '#FFFFFF',
  black: '#000000',

  // Tab bar
  tabBarBackground: '#12122A',
  tabBarActive: '#6C63FF',
  tabBarInactive: '#8E8E9A',
};

export default Colors;
