
import {
  doc,
  setDoc,
  getDoc,
  updateDoc,
  onSnapshot,
  Unsubscribe,
} from 'firebase/firestore';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { db } from '../firebase/config';
import { LocationData } from '../types';

const LAST_WRITE_KEY = '@kailocate_last_write';

/**
 * Update user's location in Firestore.
 *
 * Every write in the app goes through here, foreground and headless alike, so
 * the timestamp it records is a trustworthy answer to "is this device still
 * publishing?" — which nothing else can tell us, because a location task can
 * stay registered with the OS long after it has stopped firing.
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
    // Producing a fix at all proves the service was on.
    servicesEnabled: true,
  };

  await setDoc(doc(db, 'locations', uid), locationData);
  await AsyncStorage.setItem(LAST_WRITE_KEY, String(locationData.lastUpdated));
}

/**
 * Report whether this device can still read a position, without disturbing the
 * last known coordinates.
 *
 * A phone with location switched off simply stops writing, which friends cannot
 * tell apart from a dead battery or lost signal. Writing the reason is the only
 * way they learn it, and it is still possible to write while no fix can be had.
 */
export async function updateLocationServiceState(
  uid: string,
  enabled: boolean
): Promise<void> {
  try {
    await updateDoc(doc(db, 'locations', uid), { servicesEnabled: enabled });
  } catch (err) {
    // Deliberately an update, not a merged set: creating the document here would
    // leave a location with no coordinates, and friends have nothing to show for
    // someone who has never published a position anyway.
    console.log('[KaiLocate] No location document to flag yet:', err);
  }
}

/** Whether a location document actually carries a usable position. */
export function hasCoordinates(location: LocationData | null): boolean {
  return (
    location !== null &&
    Number.isFinite(location.latitude) &&
    Number.isFinite(location.longitude)
  );
}

/** When this device last published a position, or null if it never has. */
export async function getLastWriteAt(): Promise<number | null> {
  const stored = Number(await AsyncStorage.getItem(LAST_WRITE_KEY));
  return stored > 0 ? stored : null;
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

