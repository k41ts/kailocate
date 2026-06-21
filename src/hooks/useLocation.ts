// ===========================
// Location Hook
// ===========================

import { useState, useEffect, useCallback } from 'react';
import * as Location from 'expo-location';
import * as Battery from 'expo-battery';
import { updateLocation } from '../services/locationService';
import {
  startBackgroundLocationTracking,
  stopBackgroundLocationTracking,
} from '../services/locationTask';
import { useAuth } from './useAuth';

interface UseLocationResult {
  currentLocation: Location.LocationObject | null;
  batteryLevel: number | null;
  isTracking: boolean;
  permissionGranted: boolean | null;
  startTracking: () => Promise<void>;
  stopTracking: () => Promise<void>;
  refreshLocation: () => Promise<void>;
}

export function useLocation(): UseLocationResult {
  const { user, userProfile } = useAuth();
  const [currentLocation, setCurrentLocation] =
    useState<Location.LocationObject | null>(null);
  const [batteryLevel, setBatteryLevel] = useState<number | null>(null);
  const [isTracking, setIsTracking] = useState(false);
  const [permissionGranted, setPermissionGranted] = useState<boolean | null>(null);

  // Check permissions on mount
  useEffect(() => {
    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      setPermissionGranted(status === 'granted');
    })();
  }, []);

  // Get current location and battery
  const refreshLocation = useCallback(async () => {
    try {
      const location = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      setCurrentLocation(location);

      let battery: number | null = null;
      try {
        battery = Math.round((await Battery.getBatteryLevelAsync()) * 100);
        setBatteryLevel(battery);
      } catch {
        // Battery API might not be available on simulators
      }

      // Update Firestore if user is authenticated and sharing is enabled
      if (user && userProfile?.isLocationSharingEnabled) {
        await updateLocation(
          user.uid,
          location.coords.latitude,
          location.coords.longitude,
          battery
        );
      }
    } catch (err) {
      console.error('Failed to get location:', err);
    }
  }, [user, userProfile?.isLocationSharingEnabled]);

  // Start background tracking
  const startTracking = useCallback(async () => {
    const success = await startBackgroundLocationTracking();
    setIsTracking(success);

    // Also do an immediate update
    if (success) {
      await refreshLocation();
    }
  }, [refreshLocation]);

  // Stop background tracking
  const stopTracking = useCallback(async () => {
    await stopBackgroundLocationTracking();
    setIsTracking(false);
  }, []);

  // Auto-start tracking if location sharing is enabled
  useEffect(() => {
    if (user && userProfile?.isLocationSharingEnabled && permissionGranted) {
      refreshLocation();
    }
  }, [user, userProfile?.isLocationSharingEnabled, permissionGranted, refreshLocation]);

  return {
    currentLocation,
    batteryLevel,
    isTracking,
    permissionGranted,
    startTracking,
    stopTracking,
    refreshLocation,
  };
}
