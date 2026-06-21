// ===========================
// Friend Service
// ===========================

import {
  doc,
  setDoc,
  deleteDoc,
  collection,
  getDocs,
  onSnapshot,
  Unsubscribe,
  query,
  orderBy,
} from 'firebase/firestore';
import { db } from '../firebase/config';
import { FriendEntry } from '../types';

/**
 * Add a friend connection (bidirectional).
 * Both users can see each other's location.
 */
export async function addFriend(
  myUid: string,
  friendUid: string
): Promise<void> {
  const now = Date.now();

  // Add friend to my list
  await setDoc(doc(db, 'friends', myUid, 'list', friendUid), {
    friendUid,
    createdAt: now,
  });

  // Add me to friend's list (bidirectional)
  await setDoc(doc(db, 'friends', friendUid, 'list', myUid), {
    friendUid: myUid,
    createdAt: now,
  });
}

/**
 * Remove a friend connection (bidirectional).
 */
export async function removeFriend(
  myUid: string,
  friendUid: string
): Promise<void> {
  // Remove from my list
  await deleteDoc(doc(db, 'friends', myUid, 'list', friendUid));

  // Remove from friend's list
  await deleteDoc(doc(db, 'friends', friendUid, 'list', myUid));
}

/**
 * Get all friend UIDs for a user.
 */
export async function getFriends(uid: string): Promise<FriendEntry[]> {
  const q = query(
    collection(db, 'friends', uid, 'list'),
    orderBy('createdAt', 'desc')
  );
  const snapshot = await getDocs(q);

  return snapshot.docs.map((docSnap) => docSnap.data() as FriendEntry);
}

/**
 * Subscribe to real-time friend list updates.
 */
export function subscribeFriends(
  uid: string,
  callback: (friends: FriendEntry[]) => void
): Unsubscribe {
  const q = query(
    collection(db, 'friends', uid, 'list'),
    orderBy('createdAt', 'desc')
  );

  return onSnapshot(q, (snapshot) => {
    const friends = snapshot.docs.map(
      (docSnap) => docSnap.data() as FriendEntry
    );
    callback(friends);
  });
}
