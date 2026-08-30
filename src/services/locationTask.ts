import { Platform } from 'react-native';
import * as TaskManager from 'expo-task-manager';
import * as BackgroundTask from 'expo-background-task';
import * as Location from 'expo-location';
import * as Battery from 'expo-battery';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { auth } from '../firebase/config';
import { updateLocation, getLastWriteAt } from './locationService';
import { TrackingMode, TrackingIssue, TrackingStatus } from '../types';

export const LIVE_LOCATION_TASK = 'kailocate-background-location';
export const DAILY_LOCATION_TASK = 'kailocate-daily-location';

export const DEFAULT_TRACKING_MODE: TrackingMode = 'live';

// Balanced settles for city-block precision, which showed up as friends sitting
// a street or two away from where they actually were.
export const LOCATION_ACCURACY = Location.Accuracy.High;

const LIVE_INTERVAL_MS = 60 * 1000;
const DAILY_INTERVAL_MINUTES = 24 * 60;

// The OS decides when a periodic task actually runs and may fire it early, so
// the handler keeps its own floor to stay at roughly one write per day.
const DAILY_MIN_GAP_MS = 20 * 60 * 60 * 1000;
const DAILY_LAST_RUN_KEY = '@kailocate_daily_last_run';

// How far behind live mode may fall before its task counts as dead. Generous
// against a few missed ticks, short enough that a user notices nothing.
const LIVE_STALL_MS = 5 * LIVE_INTERVAL_MS;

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
  await updateLocation(
    uid,
    coords.latitude,
    coords.longitude,
    await readBatteryLevel()
  );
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

/**
 * Take one reading and store it, unless the last one is still recent.
 *
 * Registering the periodic task schedules its first run a full day out, so
 * enabling daily mode would otherwise leave the map empty for 24 hours. This
 * runs once at that moment and shares the same floor as the periodic task, so
 * reopening the app does not turn into an extra write.
 */
async function captureDailyLocation(uid: string): Promise<void> {
  const lastRun = Number(await AsyncStorage.getItem(DAILY_LAST_RUN_KEY)) || 0;
  if (Date.now() - lastRun < DAILY_MIN_GAP_MS) return;

  const location = await Location.getCurrentPositionAsync({
    accuracy: LOCATION_ACCURACY,
  });
  await writeLocation(uid, location.coords);
  await AsyncStorage.setItem(DAILY_LAST_RUN_KEY, String(Date.now()));
}

TaskManager.defineTask(DAILY_LOCATION_TASK, async () => {
  const uid = await resolveUid();
  if (!uid) {
    console.warn('[KaiLocate] No signed-in user, skipping daily update');
    return BackgroundTask.BackgroundTaskResult.Success;
  }

  try {
    await captureDailyLocation(uid);
    return BackgroundTask.BackgroundTaskResult.Success;
  } catch (err) {
    console.error('[KaiLocate] Failed to write daily location:', err);
    return BackgroundTask.BackgroundTaskResult.Failed;
  }
});

/**
 * Whether the device's location service itself is switched on.
 *
 * This is separate from the app's permission: a granted app on a phone with GPS
 * turned off produces no fix at all, and the two need different instructions.
 */
export async function areLocationServicesEnabled(): Promise<boolean> {
  try {
    return await Location.hasServicesEnabledAsync();
  } catch (err) {
    console.log('[KaiLocate] Could not read location service state:', err);
    return false;
  }
}

/**
 * Ask Android to switch location on through its own dialog, so the user does
 * not have to leave the app. Returns whether the service ended up enabled.
 *
 * iOS has no equivalent — location is a Settings-app toggle there — so this
 * falls back to reporting the current state.
 */
export async function promptEnableLocationServices(): Promise<boolean> {
  if (Platform.OS !== 'android') return areLocationServicesEnabled();

  try {
    await Location.enableNetworkProviderAsync();
    return true;
  } catch (err) {
    // The user declined the dialog; nothing is broken, location is just still off.
    console.log('[KaiLocate] Location service prompt declined:', err);
    return false;
  }
}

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

/** What stops tracking from starting, checked cheapest and most fixable first. */
async function preflight(): Promise<TrackingIssue | null> {
  if (!(await areLocationServicesEnabled())) return 'services-disabled';
  if (!(await ensureLocationPermissions())) return 'permission-denied';
  return null;
}

/**
 * Whether a live task the OS still lists is actually producing anything.
 *
 * `hasStartedLocationUpdatesAsync` only reports that a registration exists. The
 * task behind it can be dead — killed by an aggressive battery manager, lost
 * across an app update, or reaped with the process — and the registration
 * outlives it. Trusting that flag meant the app showed "pelacakan berjalan"
 * while the device had not published a position for days.
 */
async function isLiveTrackingProducing(): Promise<boolean> {
  const lastWrite = await getLastWriteAt();
  if (lastWrite === null) return false;
  return Date.now() - lastWrite < LIVE_STALL_MS;
}

async function startLiveTracking(): Promise<TrackingIssue | null> {
  try {
    if (await Location.hasStartedLocationUpdatesAsync(LIVE_LOCATION_TASK)) {
      if (await isLiveTrackingProducing()) return null;

      // Registered but silent: tear it down so the start below is a real restart.
      console.warn('[KaiLocate] Live tracking stalled, restarting the task');
      await stopLiveTracking();
    }
    const blocker = await preflight();
    if (blocker) return blocker;

    await Location.startLocationUpdatesAsync(LIVE_LOCATION_TASK, {
      accuracy: LOCATION_ACCURACY,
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
    return null;
  } catch (err) {
    console.error('[KaiLocate] Failed to start live tracking:', err);
    return 'start-failed';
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

async function startDailyTracking(): Promise<TrackingIssue | null> {
  try {
    const status = await BackgroundTask.getStatusAsync();
    if (status === BackgroundTask.BackgroundTaskStatus.Restricted) {
      return 'background-restricted';
    }
    const blocker = await preflight();
    if (blocker) return blocker;

    await BackgroundTask.registerTaskAsync(DAILY_LOCATION_TASK, {
      minimumInterval: DAILY_INTERVAL_MINUTES,
    });

    // The first scheduled run is a day away, so seed one reading now.
    const uid = await resolveUid();
    if (uid) await captureDailyLocation(uid);

    return null;
  } catch (err) {
    console.error('[KaiLocate] Failed to start daily tracking:', err);
    return 'start-failed';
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
 * Reports why nothing is running rather than a bare failure, because the two
 * common causes — a declined "allow all the time" grant and a device that
 * restricts background work — both need the user to act, and each needs
 * different words.
 */
export async function applyTrackingMode(
  mode: TrackingMode | null
): Promise<TrackingStatus> {
  if (mode !== 'live') await stopLiveTracking();
  if (mode !== 'daily') await stopDailyTracking();

  if (mode === null) return { mode: null, issue: null };

  const issue =
    mode === 'live' ? await startLiveTracking() : await startDailyTracking();

  return issue ? { mode: null, issue } : { mode, issue: null };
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
