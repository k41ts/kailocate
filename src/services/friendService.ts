
import {
  doc,
  setDoc,
  getDoc,
  deleteDoc,
  collection,
  onSnapshot,
  updateDoc,
  Unsubscribe,
  query,
  orderBy,
} from 'firebase/firestore';
import { db } from '../firebase/config';
import { FriendEntry, FriendRequest } from '../types';

/**
 * Send a friend request to another user.
 *
 * Requests are one-way on purpose: seeing someone's location requires them to
 * accept, so knowing a share code alone is not enough.
 */
export async function sendFriendRequest(
  fromUid: string,
  fromDisplayName: string,
  targetUid: string
): Promise<void> {
  await setDoc(doc(db, 'friendRequests', targetUid, 'incoming', fromUid), {
    fromUid,
    fromDisplayName,
    createdAt: Date.now(),
  });
}

/**
 * Whether a request from `fromUid` is already waiting for `targetUid`.
 */
export async function hasPendingRequest(
  fromUid: string,
  targetUid: string
): Promise<boolean> {
  const snap = await getDoc(
    doc(db, 'friendRequests', targetUid, 'incoming', fromUid)
  );
  return snap.exists();
}

/**
 * Subscribe to the requests waiting for a user.
 */
export function subscribeFriendRequests(
  uid: string,
  callback: (requests: FriendRequest[]) => void
): Unsubscribe {
  const q = query(
    collection(db, 'friendRequests', uid, 'incoming'),
    orderBy('createdAt', 'desc')
  );

  return onSnapshot(q, (snapshot) => {
    callback(snapshot.docs.map((docSnap) => docSnap.data() as FriendRequest));
  });
}

/**
 * Accept a request: link both users, then drop the request.
 */
export async function acceptFriendRequest(
  myUid: string,
  fromUid: string
): Promise<void> {
  const now = Date.now();

  await setDoc(doc(db, 'friends', myUid, 'list', fromUid), {
    friendUid: fromUid,
    createdAt: now,
  });

  await setDoc(doc(db, 'friends', fromUid, 'list', myUid), {
    friendUid: myUid,
    createdAt: now,
  });

  await deleteDoc(doc(db, 'friendRequests', myUid, 'incoming', fromUid));
}

/**
 * Decline a request without linking anyone.
 */
export async function declineFriendRequest(
  myUid: string,
  fromUid: string
): Promise<void> {
  await deleteDoc(doc(db, 'friendRequests', myUid, 'incoming', fromUid));
}

/**
 * Rename a friend in your own list.
 *
 * The nickname lives on your side of the pair only, so the other person keeps
 * seeing their real display name. Passing null clears it.
 */
export async function renameFriend(
  myUid: string,
  friendUid: string,
  nickname: string | null
): Promise<void> {
  await updateDoc(doc(db, 'friends', myUid, 'list', friendUid), { nickname });
}

/**
 * Remove a friend connection (bidirectional).
 */
export async function removeFriend(
  myUid: string,
  friendUid: string
): Promise<void> {
  await deleteDoc(doc(db, 'friends', myUid, 'list', friendUid));
  await deleteDoc(doc(db, 'friends', friendUid, 'list', myUid));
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
