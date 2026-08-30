import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useRef,
  ReactNode,
} from 'react';
import { AppState, AppStateStatus } from 'react-native';
import * as Location from 'expo-location';
import * as Battery from 'expo-battery';
import {
  updateLocation,
  updateLocationServiceState,
  getLastWriteAt,
} from '../services/locationService';
import {
  DEFAULT_TRACKING_MODE,
  applyTrackingMode,
  getActiveTrackingMode,
  areLocationServicesEnabled,
  promptEnableLocationServices,
  LOCATION_ACCURACY,
} from '../services/locationTask';
import { useAuth } from '../hooks/useAuth';
import { TrackingMode, TrackingIssue } from '../types';

// While the app is open the map should follow the user, not wait for the
// background task's one-minute tick (or, in daily mode, for tomorrow).
const FOREGROUND_INTERVAL_MS = 20 * 1000;
const FOREGROUND_DISTANCE_M = 20;

interface LocationContextType {
  currentLocation: Location.LocationObject | null;
  batteryLevel: number | null;
  /** The mode the OS is actually running, null when nothing is tracking. */
  activeMode: TrackingMode | null;
  /** Why tracking is off despite being switched on; null when there is no problem. */
  trackingIssue: TrackingIssue | null;
  isTracking: boolean;
  permissionGranted: boolean | null;
  /** Whether the phone's location service is on; null until first checked. */
  servicesEnabled: boolean | null;
  /** When this device last published a position; null if it never has. */
  lastWriteAt: number | null;
  stopTracking: () => Promise<void>;
  refreshLocation: () => Promise<void>;
  /** Ask the OS to switch location on, then re-check. */
  promptEnableServices: () => Promise<void>;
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
  const [servicesEnabled, setServicesEnabled] = useState<boolean | null>(null);
  const [lastWriteAt, setLastWriteAt] = useState<number | null>(null);
  const [appActive, setAppActive] = useState(AppState.currentState === 'active');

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

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (next: AppStateStatus) =>
      setAppActive(next === 'active')
    );
    return () => subscription.remove();
  }, []);

  const checkServices = useCallback(async () => {
    const enabled = await areLocationServicesEnabled();
    setServicesEnabled(enabled);
    return enabled;
  }, []);

  // The GPS switch can be flipped from the notification shade at any time, so
  // re-read it whenever the app comes back to the foreground. The publish stamp
  // is read back at the same time, because the background task may have written
  // while this component was not around to hear about it.
  useEffect(() => {
    if (!appActive) return;
    checkServices();
    getLastWriteAt().then(setLastWriteAt);
  }, [appActive, checkServices]);

  const promptEnableServices = useCallback(async () => {
    await promptEnableLocationServices();
    await checkServices();
  }, [checkServices]);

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
    // `appActive` is a dependency on purpose: a live task can be killed while
    // the app sits in the background, and coming back to the foreground is the
    // moment to notice and restart it.
  }, [user, permissionGranted, servicesEnabled, appActive, sharingEnabled, desiredMode]);

  // Friends only ever see writes. With location switched off there are none, so
  // the state itself is published — otherwise their app cannot tell "GPS is off"
  // apart from a flat battery or no signal.
  useEffect(() => {
    if (!user || servicesEnabled === null || !sharingEnabled) return;
    updateLocationServiceState(user.uid, servicesEnabled).catch((err) =>
      console.error('[KaiLocate] Failed to publish location service state:', err)
    );
  }, [user, servicesEnabled, sharingEnabled]);

  const readBatteryLevel = useCallback(async (): Promise<number | null> => {
    try {
      const level = Math.round((await Battery.getBatteryLevelAsync()) * 100);
      setBatteryLevel(level);
      return level;
    } catch (err) {
      // Battery API might not be available on simulators
      console.log('[KaiLocate] Could not read battery level:', err);
      setBatteryLevel(null);
      return null;
    }
  }, []);

  const publish = useCallback(
    async (location: Location.LocationObject) => {
      setCurrentLocation(location);
      const battery = await readBatteryLevel();
      if (!user || !sharingEnabled) return;
      await updateLocation(
        user.uid,
        location.coords.latitude,
        location.coords.longitude,
        battery
      );
      setLastWriteAt(Date.now());
    },
    [user, sharingEnabled, readBatteryLevel]
  );

  // Keep `publish` reachable from the watcher without restarting it on every
  // identity change of the callback.
  const publishRef = useRef(publish);
  useEffect(() => {
    publishRef.current = publish;
  }, [publish]);

  const refreshLocation = useCallback(async () => {
    try {
      const location = await Location.getCurrentPositionAsync({
        accuracy: LOCATION_ACCURACY,
      });
      await publishRef.current(location);
    } catch (err) {
      console.error('Failed to get location:', err);
      // A dead reading is usually the GPS switch, not a transient fault.
      await checkServices();
    }
  }, [checkServices]);

  // Follow the user while the app is in the foreground. Without this the map
  // and the friends' view keep whatever position was written last, which in
  // daily mode can be a day old.
  useEffect(() => {
    if (!permissionGranted || !appActive || servicesEnabled === false) return;
    let subscription: Location.LocationSubscription | null = null;
    let cancelled = false;

    refreshLocation();

    Location.watchPositionAsync(
      {
        accuracy: LOCATION_ACCURACY,
        timeInterval: FOREGROUND_INTERVAL_MS,
        distanceInterval: FOREGROUND_DISTANCE_M,
      },
      (location) => publishRef.current(location)
    )
      .then((sub) => {
        if (cancelled) {
          sub.remove();
          return;
        }
        subscription = sub;
      })
      .catch((err) => console.error('Failed to watch location:', err));

    return () => {
      cancelled = true;
      subscription?.remove();
    };
  }, [permissionGranted, appActive, servicesEnabled, refreshLocation]);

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
        servicesEnabled,
        lastWriteAt,
        stopTracking,
        refreshLocation,
        promptEnableServices,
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
