
import { StyleSheet, View } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { ThemeColors } from '../constants/colors';
import { FontSize, FontWeight } from "../constants/theme";
import { MainTabParamList } from '../types';
import HomeMapScreen from '../screens/HomeMapScreen';
import FriendsScreen from '../screens/FriendsScreen';
import SettingsScreen from '../screens/SettingsScreen';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BlurView } from 'expo-blur';

const Tab = createBottomTabNavigator<MainTabParamList>();

type TabStyles = ReturnType<typeof getStyles>;

/**
 * The three tabs differ only by label and icon, so their options are built here.
 * The icon name gains an "-outline" suffix while the tab is not focused.
 */
function tabOptions(styles: TabStyles, label: string, icon: 'map' | 'people' | 'settings') {
  return {
    tabBarLabel: label,
    tabBarIcon: ({ color, focused }: { color: string; focused: boolean }) => (
      <View style={focused ? styles.activeIconContainer : undefined}>
        <Ionicons name={focused ? icon : `${icon}-outline`} size={24} color={color} />
      </View>
    ),
  };
}

export default function MainTabs() {
  const { colors, isDark } = useTheme();
  const styles = getStyles(colors, isDark);
  const insets = useSafeAreaInsets();
  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarStyle: [
          styles.tabBar, 
          { 
            height: 64, 
            bottom: insets.bottom + 16,
          }
        ],
        tabBarActiveTintColor: colors.tabBarActive,
        tabBarInactiveTintColor: colors.tabBarInactive,
        tabBarLabelStyle: styles.tabBarLabel,
        tabBarItemStyle: styles.tabBarItem,
        tabBarBackground: () => (
          <View style={styles.blurContainer}>
            <BlurView 
              tint={isDark ? 'dark' : 'light'} 
              intensity={100} 
              style={[StyleSheet.absoluteFill, { backgroundColor: isDark ? 'rgba(15,15,26,0.85)' : 'rgba(255,255,255,0.85)' }]} 
            />
          </View>
        ),
      }}
    >
      <Tab.Screen
        name="HomeMap"
        component={HomeMapScreen}
        options={tabOptions(styles, 'Peta', 'map')}
      />
      <Tab.Screen
        name="Friends"
        component={FriendsScreen}
        options={tabOptions(styles, 'Teman', 'people')}
      />
      <Tab.Screen
        name="Settings"
        component={SettingsScreen}
        options={tabOptions(styles, 'Pengaturan', 'settings')}
      />
    </Tab.Navigator>
  );
}

function getStyles(colors: ThemeColors, isDark: boolean) {
  return StyleSheet.create({
  tabBar: {
    backgroundColor: 'transparent',
    borderTopWidth: 0,
    position: 'absolute',
    left: 20,
    right: 20,
    borderRadius: 32,
    elevation: 0,
    zIndex: 20,
    borderWidth: 1,
    borderColor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.05)',
  },
  blurContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: 32,
    overflow: 'hidden',
  },
  tabBarLabel: {
    fontSize: FontSize.xs,
    fontWeight: FontWeight.medium,
    marginTop: 2,
  },
  tabBarItem: {
    paddingVertical: 4,
  },
  activeIconContainer: {
    backgroundColor: colors.primary + '20',
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
}
