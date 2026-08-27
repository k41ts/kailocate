
const AVATAR_COLORS = [
  '#6366F1', '#3B82F6', '#EC4899', '#10B981',
  '#F59E0B', '#8B5CF6', '#06B6D4', '#F43F5E',
];

/**
 * Picks a stable color for a user from their UID, so the same person
 * always gets the same color on the map, in the list, and on their card.
 */
export function getAvatarColor(uid: string): string {
  let hash = 0;
  for (let i = 0; i < uid.length; i++) {
    hash = uid.charCodeAt(i) + ((hash << 5) - hash);
  }
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
}

/**
 * Takes up to two initials from a display name.
 */
export function getInitials(name: string): string {
  return name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
}
