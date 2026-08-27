
import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
} from 'react';
import * as Location from 'expo-location';
import * as Battery from 'expo-battery';
import { updateLocation } from '../services/locationService';
import {
  BACKGROUND_LOCATION_TASK,
  startBackgroundLocationTracking,
  stopBackgroundLocationTracking,
} from '../services/locationTask';
import { useAuth } from '../hooks/useAuth';

interface LocationContextType {
  currentLocation: Location.LocationObject | null;
  batteryLevel: number | null;
  isTracking: boolean;
  permissionGranted: boolean | null;
  startTracking: () => Promise<void>;
  stopTracking: () => Promise<void>;
  refreshLocation: () => Promise<void>;
}

const LocationContext = createContext<LocationContextType | undefined>(undefined);

export function LocationProvider({ children }: { children: React.ReactNode }) {
  const { user, userProfile } = useAuth();
  const [currentLocation, setCurrentLocation] =
    useState<Location.LocationObject | null>(null);
  const [batteryLevel, setBatteryLevel] = useState<number | null>(null);
  const [isTracking, setIsTracking] = useState(false);
  const [permissionGranted, setPermissionGranted] = useState<boolean | null>(null);

  useEffect(() => {
    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      setPermissionGranted(status === 'granted');
    })();
  }, []);

  // Reflect tracking that a previous session already started
  useEffect(() => {
    (async () => {
      try {
        const started = await Location.hasStartedLocationUpdatesAsync(
          BACKGROUND_LOCATION_TASK
        );
        setIsTracking(started);
      } catch (err) {
        // The task is not registered on this platform, so nothing is running
        console.log('[KaiLocate] Could not read tracking state:', err);
        setIsTracking(false);
      }
    })();
  }, []);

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

  const startTracking = useCallback(async () => {
    const success = await startBackgroundLocationTracking();
    setIsTracking(success);

    // Also do an immediate update
    if (success) {
      await refreshLocation();
    }
  }, [refreshLocation]);

  const stopTracking = useCallback(async () => {
    await stopBackgroundLocationTracking();
    setIsTracking(false);
  }, []);

  // Auto-start tracking if location sharing is enabled
  useEffect(() => {
    if (user && userProfile?.isLocationSharingEnabled && permissionGranted) {
      startTracking();
    }
  }, [user, userProfile?.isLocationSharingEnabled, permissionGranted, startTracking]);

  return (
    <LocationContext.Provider
      value={{
        currentLocation,
        batteryLevel,
        isTracking,
        permissionGranted,
        startTracking,
        stopTracking,
        refreshLocation,
      }}
    >
      {children}
    </LocationContext.Provider>
  );
}

/**
 * Hook to access the shared location state and actions.
 */
export function useLocation(): LocationContextType {
  const context = useContext(LocationContext);
  if (!context) {
    throw new Error('useLocation must be used within a LocationProvider');
  }
  return context;
}
