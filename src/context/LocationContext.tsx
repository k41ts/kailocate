import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  ReactNode,
} from 'react';
import * as Location from 'expo-location';
import * as Battery from 'expo-battery';
import { updateLocation } from '../services/locationService';
import {
  DEFAULT_TRACKING_MODE,
  applyTrackingMode,
  getActiveTrackingMode,
} from '../services/locationTask';
import { useAuth } from '../hooks/useAuth';
import { TrackingMode, TrackingIssue } from '../types';

interface LocationContextType {
  currentLocation: Location.LocationObject | null;
  batteryLevel: number | null;
  /** The mode the OS is actually running, null when nothing is tracking. */
  activeMode: TrackingMode | null;
  /** Why tracking is off despite being switched on; null when there is no problem. */
  trackingIssue: TrackingIssue | null;
  isTracking: boolean;
  permissionGranted: boolean | null;
  stopTracking: () => Promise<void>;
  refreshLocation: () => Promise<void>;
}

const LocationContext = createContext<LocationContextType | undefined>(undefined);

export function LocationProvider({ children }: { children: ReactNode }) {
  const { user, userProfile } = useAuth();
  const [currentLocation, setCurrentLocation] =
    useState<Location.LocationObject | null>(null);
  const [batteryLevel, setBatteryLevel] = useState<number | null>(null);
  const [activeMode, setActiveMode] = useState<TrackingMode | null>(null);
  const [trackingIssue, setTrackingIssue] = useState<TrackingIssue | null>(null);
  const [permissionGranted, setPermissionGranted] = useState<boolean | null>(null);

  // Check permissions on mount
  useEffect(() => {
    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      setPermissionGranted(status === 'granted');
    })();
  }, []);

  // Reflect tracking that a previous session already started
  useEffect(() => {
    getActiveTrackingMode().then(setActiveMode);
  }, []);

  const sharingEnabled = userProfile?.isLocationSharingEnabled ?? false;
  const desiredMode = userProfile?.trackingMode ?? DEFAULT_TRACKING_MODE;

  // The profile is the single source of truth: whenever the user toggles
  // sharing or picks a different mode, the OS is brought in line here.
  useEffect(() => {
    if (!user || !permissionGranted) return;
    let cancelled = false;

    applyTrackingMode(sharingEnabled ? desiredMode : null).then((status) => {
      if (cancelled) return;
      setActiveMode(status.mode);
      setTrackingIssue(status.issue);
    });

    return () => {
      cancelled = true;
    };
  }, [user, permissionGranted, sharingEnabled, desiredMode]);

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
      } catch (err) {
        // Battery API might not be available on simulators
        console.log('[KaiLocate] Could not read battery level:', err);
        setBatteryLevel(null);
      }

      if (user && sharingEnabled) {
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
  }, [user, sharingEnabled]);

  const stopTracking = useCallback(async () => {
    await applyTrackingMode(null);
    setActiveMode(null);
    setTrackingIssue(null);
  }, []);

  return (
    <LocationContext.Provider
      value={{
        currentLocation,
        batteryLevel,
        activeMode,
        trackingIssue,
        isTracking: activeMode !== null,
        permissionGranted,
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
