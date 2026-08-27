
import {
  doc,
  setDoc,
  getDoc,
  updateDoc,
  query,
  collection,
  where,
  getDocs,
} from 'firebase/firestore';
import { db } from '../firebase/config';
import { UserProfile, TrackingMode } from '../types';
import { generateShareCode } from '../utils/generateShareCode';

/**
 * Create a user profile document in Firestore.
 */
export async function createUserProfile(
  uid: string,
  data: Omit<UserProfile, 'uid'>
): Promise<void> {
  await setDoc(doc(db, 'users', uid), data);
}

/**
 * Get a user profile by UID.
 */
export async function getUserProfile(uid: string): Promise<UserProfile | null> {
  const docSnap = await getDoc(doc(db, 'users', uid));
  if (docSnap.exists()) {
    return { uid: docSnap.id, ...docSnap.data() } as UserProfile;
  }
  return null;
}

/**
 * Find a user by their unique share code.
 */
export async function getUserByShareCode(
  shareCode: string
): Promise<UserProfile | null> {
  const q = query(
    collection(db, 'users'),
    where('shareCode', '==', shareCode.toUpperCase())
  );
  const snapshot = await getDocs(q);

  if (snapshot.empty) {
    return null;
  }

  const docSnap = snapshot.docs[0];
  return { uid: docSnap.id, ...docSnap.data() } as UserProfile;
}

/**
 * Toggle location sharing on/off for a user.
 */
export async function updateLocationSharingEnabled(
  uid: string,
  enabled: boolean
): Promise<void> {
  await updateDoc(doc(db, 'users', uid), {
    isLocationSharingEnabled: enabled,
  });
}

/**
 * Switch a user between live and once-a-day tracking.
 */
export async function updateTrackingMode(
  uid: string,
  trackingMode: TrackingMode
): Promise<void> {
  await updateDoc(doc(db, 'users', uid), { trackingMode });
}

/**
 * Update user display name.
 */
export async function updateDisplayName(
  uid: string,
  displayName: string
): Promise<void> {
  await updateDoc(doc(db, 'users', uid), { displayName });
}

/**
 * Generate a share code that no other user holds yet.
 * The code space is 32^6, so collisions are rare but not impossible.
 */
export async function generateUniqueShareCode(): Promise<string> {
  for (let attempt = 0; attempt < 5; attempt++) {
    const code = generateShareCode();
    const existing = await getUserByShareCode(code);
    if (!existing) return code;
  }
  throw new Error('Gagal membuat kode berbagi yang unik. Coba lagi.');
}
