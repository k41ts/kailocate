import { FriendWithDetails } from '../types';

/**
 * The name to show for a friend: their own display name unless the viewer has
 * renamed them. Every place that renders a friend goes through this so a
 * rename is consistent across the map, markers and the friend list.
 */
export function getFriendLabel(friend: FriendWithDetails): string {
  const nickname = friend.nickname?.trim();
  return nickname ? nickname : friend.displayName;
}
