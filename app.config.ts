import type { ConfigContext, ExpoConfig } from 'expo/config';

/**
 * Layers environment values on top of app.json.
 *
 * None of these are secrets — Firebase web config and OAuth client IDs ship
 * inside every client build by design. They live here so a build can be pointed
 * at a different project without editing source, and so the Maps key is easy to
 * rotate. The Maps key must still be restricted by package name + SHA-1 in the
 * Google Cloud console; see README.
 */
export default ({ config }: ConfigContext): ExpoConfig => {
  const env = process.env;

  return {
    ...config,
    name: config.name ?? 'KaiLocate',
    slug: config.slug ?? 'kailocate',
    android: {
      ...config.android,
      config: {
        googleMaps: {
          apiKey:
            env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY ??
            'AIzaSyA23LwGa1iPLqH3iqTDaQloxCe7gtkKqOk',
        },
      },
    },
    extra: {
      ...config.extra,
      googleWebClientId:
        env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID ??
        '881496847703-mt9q7u9eh1e72pp6t77e2teo3njv1kb7.apps.googleusercontent.com',
      firebase: {
        apiKey: env.EXPO_PUBLIC_FIREBASE_API_KEY ?? 'AIzaSyBlau-OvErCU3YsdLEkTDeEwmyW-qy4C-Y',
        authDomain: env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN ?? 'kailocate.firebaseapp.com',
        projectId: env.EXPO_PUBLIC_FIREBASE_PROJECT_ID ?? 'kailocate',
        storageBucket:
          env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET ?? 'kailocate.firebasestorage.app',
        messagingSenderId: env.EXPO_PUBLIC_FIREBASE_SENDER_ID ?? '881496847703',
        appId:
          env.EXPO_PUBLIC_FIREBASE_APP_ID ??
          '1:881496847703:web:ebb3a5fb8ed06722b97a12',
        measurementId: env.EXPO_PUBLIC_FIREBASE_MEASUREMENT_ID ?? 'G-947YRT9JK0',
      },
    },
  };
};
