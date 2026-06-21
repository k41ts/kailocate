// ===========================
// Friends Hook
// ===========================

import { useState, useEffect, useCallback } from 'react';
import { subscribeFriends, addFriend as addFriendService, removeFriend as removeFriendService } from '../services/friendService';
import { getUserProfile, getUserByShareCode } from '../services/userService';
import { subscribeToLocation } from '../services/locationService';
import { useAuth } from './useAuth';
import { FriendWithDetails, LocationData, FriendEntry } from '../types';
import { Unsubscribe } from 'firebase/firestore';

interface UseFriendsResult {
  friends: FriendWithDetails[];
  loading: boolean;
  error: string | null;
  addFriendByCode: (code: string) => Promise<string>;
  removeFriend: (friendUid: string) => Promise<void>;
  refreshFriends: () => void;
}

export function useFriends(): UseFriendsResult {
  const { user } = useAuth();
  const [friends, setFriends] = useState<FriendWithDetails[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    if (!user) {
      setFriends([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    const locationUnsubscribers: Unsubscribe[] = [];

    // Subscribe to friend list
    const unsubFriends = subscribeFriends(user.uid, async (friendEntries: FriendEntry[]) => {
      // Cleanup old location subscriptions
      locationUnsubscribers.forEach((unsub) => unsub());
      locationUnsubscribers.length = 0;

      if (friendEntries.length === 0) {
        setFriends([]);
        setLoading(false);
        return;
      }

      // Fetch all friend profiles
      const friendProfiles = await Promise.all(
        friendEntries.map(async (entry) => {
          const profile = await getUserProfile(entry.friendUid);
          return profile;
        })
      );

      // Initialize friends with null locations
      const initialFriends: FriendWithDetails[] = friendProfiles
        .filter((p) => p !== null)
        .map((profile) => ({
          uid: profile!.uid,
          displayName: profile!.displayName,
          email: profile!.email,
          location: null,
          isLocationSharingEnabled: profile!.isLocationSharingEnabled,
        }));

      setFriends(initialFriends);
      setLoading(false);

      // Subscribe to each friend's location
      initialFriends.forEach((friend) => {
        if (friend.isLocationSharingEnabled) {
          const unsub = subscribeToLocation(friend.uid, (location: LocationData | null) => {
            setFriends((prev) =>
              prev.map((f) =>
                f.uid === friend.uid ? { ...f, location } : f
              )
            );
          });
          locationUnsubscribers.push(unsub);
        }
      });
    });

    return () => {
      unsubFriends();
      locationUnsubscribers.forEach((unsub) => unsub());
    };
  }, [user, refreshKey]);

  // Add friend by share code
  const addFriendByCode = useCallback(
    async (code: string): Promise<string> => {
      if (!user) throw new Error('Harus login terlebih dahulu');

      const trimmedCode = code.trim().toUpperCase();
      if (trimmedCode.length !== 6) {
        throw new Error('Kode harus 6 karakter');
      }

      // Find user by code
      const friendProfile = await getUserByShareCode(trimmedCode);
      if (!friendProfile) {
        throw new Error('Kode tidak ditemukan');
      }

      // Can't add yourself
      if (friendProfile.uid === user.uid) {
        throw new Error('Tidak bisa menambahkan diri sendiri');
      }

      // Check if already friends
      const alreadyFriend = friends.find((f) => f.uid === friendProfile.uid);
      if (alreadyFriend) {
        throw new Error('Sudah berteman dengan pengguna ini');
      }

      // Add friend
      await addFriendService(user.uid, friendProfile.uid);
      return friendProfile.displayName;
    },
    [user, friends]
  );

  // Remove friend
  const removeFriend = useCallback(
    async (friendUid: string) => {
      if (!user) return;
      await removeFriendService(user.uid, friendUid);
    },
    [user]
  );

  const refreshFriends = useCallback(() => {
    setRefreshKey((k) => k + 1);
  }, []);

  return {
    friends,
    loading,
    error,
    addFriendByCode,
    removeFriend,
    refreshFriends,
  };
}
