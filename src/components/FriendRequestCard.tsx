import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { ThemeColors } from '../constants/colors';
import { FontSize, FontWeight, Spacing } from '../constants/theme';
import { FriendRequest } from '../types';
import { getAvatarColor, getInitials } from '../utils/avatar';

interface FriendRequestCardProps {
  request: FriendRequest;
  onAccept: (fromUid: string) => void;
  onDecline: (fromUid: string) => void;
}

export default function FriendRequestCard({
  request,
  onAccept,
  onDecline,
}: FriendRequestCardProps) {
  const { colors } = useTheme();
  const styles = getStyles(colors);

  return (
    <LinearGradient
      colors={colors.gradientSurface}
      style={styles.card}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
    >
      <View
        style={[styles.avatar, { backgroundColor: getAvatarColor(request.fromUid) }]}
      >
        <Text style={styles.avatarText}>{getInitials(request.fromDisplayName)}</Text>
      </View>
      <Text style={styles.name} numberOfLines={1}>
        {request.fromDisplayName}
      </Text>
      <TouchableOpacity
        style={styles.decline}
        onPress={() => onDecline(request.fromUid)}
        accessibilityLabel={`Tolak permintaan dari ${request.fromDisplayName}`}
      >
        <Ionicons name="close" size={20} color={colors.error} />
      </TouchableOpacity>
      <TouchableOpacity
        style={styles.accept}
        onPress={() => onAccept(request.fromUid)}
        accessibilityLabel={`Terima permintaan dari ${request.fromDisplayName}`}
      >
        <Ionicons name="checkmark" size={20} color={colors.white} />
      </TouchableOpacity>
    </LinearGradient>
  );
}

function getStyles(colors: ThemeColors) {
  return StyleSheet.create({
    card: {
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
    avatar: {
      width: 44,
      height: 44,
      borderRadius: 22,
      justifyContent: 'center',
      alignItems: 'center',
    },
    avatarText: {
      color: colors.white,
      fontSize: FontSize.md,
      fontWeight: FontWeight.bold,
    },
    name: {
      flex: 1,
      color: colors.text,
      fontSize: FontSize.md,
      fontWeight: FontWeight.semibold,
    },
    decline: {
      width: 40,
      height: 40,
      borderRadius: 20,
      justifyContent: 'center',
      alignItems: 'center',
      backgroundColor: colors.error + '1A',
      borderWidth: 1,
      borderColor: colors.error + '33',
    },
    accept: {
      width: 40,
      height: 40,
      borderRadius: 20,
      justifyContent: 'center',
      alignItems: 'center',
      backgroundColor: colors.primary,
    },
  });
}
