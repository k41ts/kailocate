import * as TaskManager from 'expo-task-manager';
import * as BackgroundTask from 'expo-background-task';
import * as Location from 'expo-location';
import * as Battery from 'expo-battery';
import { doc, setDoc } from 'firebase/firestore';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { db, auth } from '../firebase/config';
import { TrackingMode } from '../types';

export const LIVE_LOCATION_TASK = 'kailocate-background-location';
export const DAILY_LOCATION_TASK = 'kailocate-daily-location';

export const DEFAULT_TRACKING_MODE: TrackingMode = 'live';

const LIVE_INTERVAL_MS = 60 * 1000;
const DAILY_INTERVAL_MINUTES = 24 * 60;

// The OS decides when a periodic task actually runs and may fire it early, so
// the handler keeps its own floor to stay at roughly one write per day.
const DAILY_MIN_GAP_MS = 20 * 60 * 60 * 1000;
const DAILY_LAST_RUN_KEY = '@kailocate_daily_last_run';

/**
 * Resolve the signed-in uid inside a headless task.
 *
 * Background tasks start in a fresh JS context where the Firebase session has
 * not been read back from AsyncStorage yet, so `auth.currentUser` is null even
 * for a signed-in user. Waiting for persistence is what gives Firestore an ID
 * token to attach — without it every write is rejected by the security rules.
 */
async function resolveUid(): Promise<string | null> {
  await auth.authStateReady();
  return auth.currentUser?.uid ?? null;
}

async function readBatteryLevel(): Promise<number | null> {
  try {
    return Math.round((await Battery.getBatteryLevelAsync()) * 100);
  } catch (err) {
    // Battery API is unavailable on some emulators; report unknown instead
    console.log('[KaiLocate] Could not read battery level:', err);
    return null;
  }
}

async function writeLocation(
  uid: string,
  coords: Location.LocationObjectCoords
): Promise<void> {
  await setDoc(doc(db, 'locations', uid), {
    latitude: coords.latitude,
    longitude: coords.longitude,
    batteryLevel: await readBatteryLevel(),
    lastUpdated: Date.now(),
  });
}

TaskManager.defineTask(LIVE_LOCATION_TASK, async ({ data, error }) => {
  if (error) {
    console.error('[KaiLocate] Live location error:', error.message);
    return;
  }

  const { locations } = (data ?? {}) as { locations?: Location.LocationObject[] };
  const location = locations?.[0];
  if (!location) return;

  const uid = await resolveUid();
  if (!uid) {
    console.warn('[KaiLocate] No signed-in user, skipping live update');
    return;
  }

  try {
    await writeLocation(uid, location.coords);
  } catch (err) {
    console.error('[KaiLocate] Failed to write live location:', err);
  }
});

TaskManager.defineTask(DAILY_LOCATION_TASK, async () => {
  const uid = await resolveUid();
  if (!uid) {
    console.warn('[KaiLocate] No signed-in user, skipping daily update');
    return BackgroundTask.BackgroundTaskResult.Success;
  }

  const lastRun = Number(await AsyncStorage.getItem(DAILY_LAST_RUN_KEY)) || 0;
  if (Date.now() - lastRun < DAILY_MIN_GAP_MS) {
    return BackgroundTask.BackgroundTaskResult.Success;
  }

  try {
    const location = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.Balanced,
    });
    await writeLocation(uid, location.coords);
    await AsyncStorage.setItem(DAILY_LAST_RUN_KEY, String(Date.now()));
    return BackgroundTask.BackgroundTaskResult.Success;
  } catch (err) {
    console.error('[KaiLocate] Failed to write daily location:', err);
    return BackgroundTask.BackgroundTaskResult.Failed;
  }
});

/**
 * Both modes read location while the app is backgrounded, so both need the
 * "allow all the time" grant. Android asks for it as a second, separate prompt.
 */
async function ensureLocationPermissions(): Promise<boolean> {
  const { status: foreground } = await Location.requestForegroundPermissionsAsync();
  if (foreground !== 'granted') {
    console.log('[KaiLocate] Foreground permission denied');
    return false;
  }

  const { status: background } = await Location.requestBackgroundPermissionsAsync();
  if (background !== 'granted') {
    console.log('[KaiLocate] Background permission denied');
    return false;
  }

  return true;
}

async function startLiveTracking(): Promise<boolean> {
  try {
    if (await Location.hasStartedLocationUpdatesAsync(LIVE_LOCATION_TASK)) {
      return true;
    }
    if (!(await ensureLocationPermissions())) return false;

    await Location.startLocationUpdatesAsync(LIVE_LOCATION_TASK, {
      accuracy: Location.Accuracy.Balanced,
      timeInterval: LIVE_INTERVAL_MS,
      // Android treats time and distance as an AND: leaving distance at 0 keeps
      // updates flowing on the timer even when the user is standing still.
      distanceInterval: 0,
      showsBackgroundLocationIndicator: true,
      foregroundService: {
        notificationTitle: 'KaiLocate',
        notificationBody: 'Berbagi lokasi langsung aktif',
        notificationColor: '#6C63FF',
      },
    });
    return true;
  } catch (err) {
    console.error('[KaiLocate] Failed to start live tracking:', err);
    return false;
  }
}

async function stopLiveTracking(): Promise<void> {
  try {
    if (await Location.hasStartedLocationUpdatesAsync(LIVE_LOCATION_TASK)) {
      await Location.stopLocationUpdatesAsync(LIVE_LOCATION_TASK);
    }
  } catch (err) {
    console.error('[KaiLocate] Failed to stop live tracking:', err);
  }
}

async function startDailyTracking(): Promise<boolean> {
  try {
    const status = await BackgroundTask.getStatusAsync();
    if (status === BackgroundTask.BackgroundTaskStatus.Restricted) {
      console.log('[KaiLocate] Background tasks are restricted on this device');
      return false;
    }
    if (!(await ensureLocationPermissions())) return false;

    await BackgroundTask.registerTaskAsync(DAILY_LOCATION_TASK, {
      minimumInterval: DAILY_INTERVAL_MINUTES,
    });
    return true;
  } catch (err) {
    console.error('[KaiLocate] Failed to start daily tracking:', err);
    return false;
  }
}

async function stopDailyTracking(): Promise<void> {
  try {
    if (await TaskManager.isTaskRegisteredAsync(DAILY_LOCATION_TASK)) {
      await BackgroundTask.unregisterTaskAsync(DAILY_LOCATION_TASK);
    }
  } catch (err) {
    console.error('[KaiLocate] Failed to stop daily tracking:', err);
  }
}

/**
 * Switch to `mode`, or stop everything when it is null.
 *
 * Returns the mode that is actually running, which is null when the user
 * declined a permission or the device restricts background work.
 */
export async function applyTrackingMode(
  mode: TrackingMode | null
): Promise<TrackingMode | null> {
  if (mode !== 'live') await stopLiveTracking();
  if (mode !== 'daily') await stopDailyTracking();

  if (mode === 'live') return (await startLiveTracking()) ? 'live' : null;
  if (mode === 'daily') return (await startDailyTracking()) ? 'daily' : null;
  return null;
}

/**
 * Which mode the OS is currently running, independent of what the profile says.
 */
export async function getActiveTrackingMode(): Promise<TrackingMode | null> {
  try {
    if (await Location.hasStartedLocationUpdatesAsync(LIVE_LOCATION_TASK)) {
      return 'live';
    }
    if (await TaskManager.isTaskRegisteredAsync(DAILY_LOCATION_TASK)) {
      return 'daily';
    }
    return null;
  } catch (err) {
    console.log('[KaiLocate] Could not read tracking state:', err);
    return null;
  }
}
