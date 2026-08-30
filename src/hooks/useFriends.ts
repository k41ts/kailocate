
import { useState, useEffect, useCallback } from 'react';
import {
  subscribeFriends,
  subscribeFriendRequests,
  sendFriendRequest,
  hasPendingRequest,
  acceptFriendRequest as acceptRequestService,
  declineFriendRequest as declineRequestService,
  removeFriend as removeFriendService,
  renameFriend as renameFriendService,
} from '../services/friendService';
import {
  getUserProfile,
  getUserByShareCode,
  subscribeToUserProfile,
} from '../services/userService';
import { subscribeToLocation } from '../services/locationService';
import { useAuth } from './useAuth';
import {
  FriendWithDetails,
  FriendRequest,
  LocationData,
  FriendEntry,
} from '../types';
import { Unsubscribe } from 'firebase/firestore';

interface UseFriendsResult {
  friends: FriendWithDetails[];
  requests: FriendRequest[];
  loading: boolean;
  addFriendByCode: (code: string) => Promise<string>;
  acceptRequest: (fromUid: string) => Promise<void>;
  declineRequest: (fromUid: string) => Promise<void>;
  removeFriend: (friendUid: string) => Promise<void>;
  renameFriend: (friendUid: string, nickname: string | null) => Promise<void>;
  refreshFriends: () => void;
}

export function useFriends(): UseFriendsResult {
  const { user, userProfile } = useAuth();
  const [friends, setFriends] = useState<FriendWithDetails[]>([]);
  const [requests, setRequests] = useState<FriendRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    if (!user) {
      setFriends([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    // Profile and location listeners, torn down together whenever the friend
    // list itself changes.
    const detailUnsubscribers: Unsubscribe[] = [];

    // Subscribe to friend list
    const unsubFriends = subscribeFriends(user.uid, async (friendEntries: FriendEntry[]) => {
      // Cleanup listeners from the previous version of the list
      detailUnsubscribers.forEach((unsub) => unsub());
      detailUnsubscribers.length = 0;

      if (friendEntries.length === 0) {
        setFriends([]);
        setLoading(false);
        return;
      }

      // Fetch all friend profiles, keeping the nickname that lives on our own
      // side of the pair rather than on their profile.
      const nicknames = new Map(
        friendEntries.map((entry) => [entry.friendUid, entry.nickname ?? null])
      );
      const friendProfiles = await Promise.all(
        friendEntries.map(async (entry) => {
          const profile = await getUserProfile(entry.friendUid);
          return profile;
        })
      );

      // Initialize friends, preserving existing location data if available
      setFriends((prevFriends) => {
        const newFriends: FriendWithDetails[] = friendProfiles
          .filter((p) => p !== null)
          .map((profile) => {
            const existing = prevFriends.find((f) => f.uid === profile!.uid);
            return {
              uid: profile!.uid,
              displayName: profile!.displayName,
              nickname: nicknames.get(profile!.uid) ?? null,
              email: profile!.email,
              location: existing?.location || null,
              isLocationSharingEnabled: profile!.isLocationSharingEnabled,
            };
          });
        return newFriends;
      });
      setLoading(false);

      const patchFriend = (uid: string, changes: Partial<FriendWithDetails>) =>
        setFriends((prev) =>
          prev.map((f) => (f.uid === uid ? { ...f, ...changes } : f))
        );

      // Both listeners run for every friend, including one who is not sharing
      // right now. Subscribing only to sharers froze that flag at whatever it
      // was when the friend list last changed, so a friend who switched sharing
      // back on stayed invisible until the app was restarted.
      friendProfiles.forEach((profile) => {
        if (!profile) return;
        const { uid } = profile;

        detailUnsubscribers.push(
          subscribeToUserProfile(uid, (live) => {
            if (!live) return;
            patchFriend(uid, {
              displayName: live.displayName,
              email: live.email,
              isLocationSharingEnabled: live.isLocationSharingEnabled,
            });
          })
        );

        detailUnsubscribers.push(
          subscribeToLocation(uid, (location: LocationData | null) =>
            patchFriend(uid, { location })
          )
        );
      });
    });

    return () => {
      unsubFriends();
      detailUnsubscribers.forEach((unsub) => unsub());
    };
  }, [user, refreshKey]);

  // Subscribe to incoming friend requests
  useEffect(() => {
    if (!user) {
      setRequests([]);
      return;
    }
    return subscribeFriendRequests(user.uid, setRequests);
  }, [user]);

  // Send a friend request by share code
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

      if (await hasPendingRequest(user.uid, friendProfile.uid)) {
        throw new Error('Permintaan sudah dikirim, tunggu konfirmasi');
      }

      await sendFriendRequest(
        user.uid,
        userProfile?.displayName ?? user.displayName ?? 'Pengguna',
        friendProfile.uid
      );
      return friendProfile.displayName;
    },
    [user, userProfile, friends]
  );

  const acceptRequest = useCallback(
    async (fromUid: string) => {
      if (!user) return;
      await acceptRequestService(user.uid, fromUid);
    },
    [user]
  );

  const declineRequest = useCallback(
    async (fromUid: string) => {
      if (!user) return;
      await declineRequestService(user.uid, fromUid);
    },
    [user]
  );

  // Remove friend
  const removeFriend = useCallback(
    async (friendUid: string) => {
      if (!user) return;
      await removeFriendService(user.uid, friendUid);
    },
    [user]
  );

  const renameFriend = useCallback(
    async (friendUid: string, nickname: string | null) => {
      if (!user) return;
      const trimmed = nickname?.trim();
      await renameFriendService(user.uid, friendUid, trimmed ? trimmed : null);
    },
    [user]
  );

  const refreshFriends = useCallback(() => {
    setRefreshKey((k) => k + 1);
  }, []);

  return {
    friends,
    requests,
    loading,
    addFriendByCode,
    acceptRequest,
    declineRequest,
    removeFriend,
    renameFriend,
    refreshFriends,
  };
}
