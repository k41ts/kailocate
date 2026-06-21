// ===========================
// Location Service
// ===========================

import {
  doc,
  setDoc,
  getDoc,
  onSnapshot,
  Unsubscribe,
} from 'firebase/firestore';
import { db } from '../firebase/config';
import { LocationData } from '../types';

/**
 * Update user's location in Firestore.
 */
export async function updateLocation(
  uid: string,
  latitude: number,
  longitude: number,
  batteryLevel: number | null
): Promise<void> {
  const locationData: LocationData = {
    latitude,
    longitude,
    batteryLevel,
    lastUpdated: Date.now(),
  };

  await setDoc(doc(db, 'locations', uid), locationData);
}

/**
 * Get a user's last known location.
 */
export async function getLocation(uid: string): Promise<LocationData | null> {
  const docSnap = await getDoc(doc(db, 'locations', uid));
  if (docSnap.exists()) {
    return docSnap.data() as LocationData;
  }
  return null;
}

/**
 * Subscribe to real-time location updates for a user.
 */
export function subscribeToLocation(
  uid: string,
  callback: (location: LocationData | null) => void
): Unsubscribe {
  return onSnapshot(doc(db, 'locations', uid), (docSnap) => {
    if (docSnap.exists()) {
      callback(docSnap.data() as LocationData);
    } else {
      callback(null);
    }
  });
}

/**
 * Get multiple users' locations at once.
 */
export async function getMultipleLocations(
  uids: string[]
): Promise<Map<string, LocationData>> {
  const locations = new Map<string, LocationData>();

  // Fetch in parallel
  const promises = uids.map(async (uid) => {
    const location = await getLocation(uid);
    if (location) {
      locations.set(uid, location);
    }
  });

  await Promise.all(promises);
  return locations;
}
