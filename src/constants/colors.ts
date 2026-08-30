
export const DarkColors = {
  // Primary brand colors
  primary: '#00E5FF',
  primaryLight: '#80F2FF',
  primaryDark: '#0099CC',

  // Secondary accent
  secondary: '#7B2CBF',
  secondaryLight: '#9D4EDD',
  secondaryDark: '#5A189A',

  // Accent / alerts
  accent: '#FF0054',

  // Backgrounds
  background: '#0B0D17', // Very deep blue/black
  surface: 'rgba(255, 255, 255, 0.03)', // Barely visible white for glass
  surfaceElevated: 'rgba(255, 255, 255, 0.08)',
  surfaceLight: 'rgba(255, 255, 255, 0.15)',
  blurSurface: 'rgba(11, 13, 23, 0.4)',
  blurTabBar: 'rgba(11, 13, 23, 0.65)',

  // Text
  text: '#FFFFFF',
  textSecondary: '#B0B5C9',
  textMuted: '#6D758F',
  textInverse: '#0B0D17',

  // Status colors
  success: '#00F5D4',
  warning: '#FEE440',
  error: '#FF0054',
  info: '#00BBF9',

  // Battery colors
  batteryHigh: '#00F5D4',
  batteryMedium: '#FEE440',
  batteryLow: '#FF0054',

  // Last seen colors
  lastSeenRecent: '#00F5D4',
  lastSeenMedium: '#FEE440',
  lastSeenOld: '#FF9F1C',
  lastSeenVeryOld: '#FF0054',

  // Gradients
  gradientPrimary: ['#3A0CA3', '#4361EE'] as [string, string],
  gradientDark: ['#0B0D17', '#1A1025'] as [string, string],
  gradientAccent: ['#F72585', '#7209B7'] as [string, string],
  gradientSurface: ['rgba(255,255,255,0.1)', 'rgba(255,255,255,0.02)'] as [string, string],
  gradientScreen: ['#100B29', '#1A1448', '#0F172A', '#020617'] as [string, string, string, string],
  gradientOverlay: ['rgba(15,23,42,0.9)', 'rgba(2,6,23,0.95)'] as [string, string],

  // Glass surfaces (frosted cards, orbs, insets)
  orbPrimary: 'rgba(124, 58, 237, 0.4)',
  orbSecondary: 'rgba(56, 189, 248, 0.25)',
  glassBorder: 'rgba(255, 255, 255, 0.2)',
  glassBorderTop: 'rgba(255, 255, 255, 0.4)',
  glassBorderLeft: 'rgba(255, 255, 255, 0.3)',
  glassFill: 'rgba(255, 255, 255, 0.1)',
  glassInset: 'rgba(0, 0, 0, 0.2)',

  // Overlays that sit on top of the map. The map is its own artwork, so these
  // need far more opacity than the app's other glass to stay readable.
  mapOverlay: 'rgba(16, 19, 33, 0.92)',
  mapOverlayBorder: 'rgba(255, 255, 255, 0.18)',

  // Misc
  border: 'rgba(255, 255, 255, 0.15)', // Glassy border
  divider: 'rgba(255, 255, 255, 0.08)',
  overlay: 'rgba(0, 0, 0, 0.7)',
  transparent: 'transparent',
  white: '#FFFFFF',
  black: '#000000',

  // Tab bar
  tabBarBackground: 'transparent',
  tabBarActive: '#00E5FF',
  tabBarInactive: '#6D758F',
};

export const LightColors: typeof DarkColors = {
  ...DarkColors,
  
  // Backgrounds
  background: '#F8F9FA',
  surface: '#FFFFFF',
  surfaceElevated: '#F1F3F5',
  surfaceLight: '#E9ECEF',
  blurSurface: 'rgba(255,255,255,0.75)',
  blurTabBar: 'rgba(255,255,255,0.85)',

  // Text
  text: '#212529',
  textSecondary: '#495057',
  textMuted: '#868E96',
  textInverse: '#FFFFFF',

  // Gradients
  gradientDark: ['#F8F9FA', '#FFFFFF'] as [string, string],
  gradientSurface: ['#FFFFFF', '#F1F3F5'] as [string, string],
  gradientScreen: ['#FFFFFF', '#F1F5F9', '#F8F9FA', '#EEF2F7'] as [string, string, string, string],
  gradientOverlay: ['rgba(248,249,250,0.9)', 'rgba(233,236,239,0.95)'] as [string, string],

  // Glass surfaces (frosted cards, orbs, insets)
  orbPrimary: 'rgba(124, 58, 237, 0.12)',
  orbSecondary: 'rgba(56, 189, 248, 0.12)',
  glassBorder: 'rgba(0, 0, 0, 0.08)',
  glassBorderTop: 'rgba(0, 0, 0, 0.05)',
  glassBorderLeft: 'rgba(0, 0, 0, 0.06)',
  glassFill: 'rgba(0, 0, 0, 0.04)',
  glassInset: 'rgba(0, 0, 0, 0.04)',
  mapOverlay: 'rgba(255, 255, 255, 0.94)',
  mapOverlayBorder: 'rgba(0, 0, 0, 0.10)',

  // Misc
  border: '#DEE2E6',
  divider: '#E9ECEF',
  overlay: 'rgba(0, 0, 0, 0.4)',

  // Tab bar
  tabBarBackground: '#FFFFFF',
  tabBarInactive: '#ADB5BD',
};

export type ThemeColors = typeof DarkColors;
export default DarkColors;
