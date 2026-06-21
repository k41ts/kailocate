// ===========================
// Background Location Task
// ===========================
// 
// IMPORTANT: This file must be imported at the TOP LEVEL of App.tsx
// so the task is registered before React renders.
//

import * as TaskManager from 'expo-task-manager';
import * as Location from 'expo-location';
import * as Battery from 'expo-battery';
import { doc, setDoc } from 'firebase/firestore';
import { db, auth } from '../firebase/config';

export const BACKGROUND_LOCATION_TASK = 'kailocate-background-location';

// Define the background task at module scope
TaskManager.defineTask(BACKGROUND_LOCATION_TASK, async ({ data, error }) => {
  if (error) {
    console.error('[KaiLocate] Background location error:', error.message);
    return;
  }

  if (data) {
    const { locations } = data as { locations: Location.LocationObject[] };
    const location = locations[0];

    if (!location) return;

    // Get current user
    const user = auth.currentUser;
    if (!user) {
      console.log('[KaiLocate] No authenticated user, skipping location update');
      return;
    }

    try {
      // Get battery level
      let batteryLevel: number | null = null;
      try {
        batteryLevel = await Battery.getBatteryLevelAsync();
        batteryLevel = Math.round(batteryLevel * 100);
      } catch {
        console.log('[KaiLocate] Could not read battery level');
      }

      // Write to Firestore
      await setDoc(doc(db, 'locations', user.uid), {
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
        batteryLevel,
        lastUpdated: Date.now(),
      });

      console.log('[KaiLocate] Location updated successfully');
    } catch (err) {
      console.error('[KaiLocate] Failed to update location:', err);
    }
  }
});

/**
 * Start background location tracking.
 */
export async function startBackgroundLocationTracking(): Promise<boolean> {
  try {
    // Check if already tracking
    const isTracking = await Location.hasStartedLocationUpdatesAsync(
      BACKGROUND_LOCATION_TASK
    );
    if (isTracking) {
      console.log('[KaiLocate] Already tracking location');
      return true;
    }

    // Request permissions
    const { status: foregroundStatus } =
      await Location.requestForegroundPermissionsAsync();
    if (foregroundStatus !== 'granted') {
      console.log('[KaiLocate] Foreground permission denied');
      return false;
    }

    const { status: backgroundStatus } =
      await Location.requestBackgroundPermissionsAsync();
    if (backgroundStatus !== 'granted') {
      console.log('[KaiLocate] Background permission denied');
      return false;
    }

    // Start tracking
    await Location.startLocationUpdatesAsync(BACKGROUND_LOCATION_TASK, {
      accuracy: Location.Accuracy.Balanced,
      timeInterval: 30 * 60 * 1000, // 30 minutes
      distanceInterval: 100, // or 100 meters, whichever comes first
      deferredUpdatesInterval: 30 * 60 * 1000,
      showsBackgroundLocationIndicator: true,
      foregroundService: {
        notificationTitle: 'KaiLocate',
        notificationBody: 'Berbagi lokasi aktif',
        notificationColor: '#6C63FF',
      },
    });

    console.log('[KaiLocate] Background location tracking started');
    return true;
  } catch (err) {
    console.error('[KaiLocate] Failed to start tracking:', err);
    return false;
  }
}

/**
 * Stop background location tracking.
 */
export async function stopBackgroundLocationTracking(): Promise<void> {
  try {
    const isTracking = await Location.hasStartedLocationUpdatesAsync(
      BACKGROUND_LOCATION_TASK
    );
    if (isTracking) {
      await Location.stopLocationUpdatesAsync(BACKGROUND_LOCATION_TASK);
      console.log('[KaiLocate] Background location tracking stopped');
    }
  } catch (err) {
    console.error('[KaiLocate] Failed to stop tracking:', err);
  }
}
