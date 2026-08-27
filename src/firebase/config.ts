
import Constants from 'expo-constants';
import { initializeApp, getApps } from 'firebase/app';
import {
  initializeAuth,
  getAuth,
  // @ts-ignore - React Native persistence adapter is untyped in the web SDK
  getReactNativePersistence as getRNPersistence,
} from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import AsyncStorage from '@react-native-async-storage/async-storage';

interface FirebaseConfig {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket: string;
  messagingSenderId: string;
  appId: string;
  measurementId?: string;
}

const firebaseConfig = Constants.expoConfig?.extra?.firebase as
  | FirebaseConfig
  | undefined;

if (!firebaseConfig?.apiKey) {
  throw new Error(
    'Firebase config missing. Check extra.firebase in app.config.ts.'
  );
}

// Initialize Firebase (prevent duplicate initialization)
const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];

// Initialize Auth with AsyncStorage persistence for React Native
let auth: ReturnType<typeof getAuth>;
try {
  auth = initializeAuth(app, {
    persistence: getRNPersistence(AsyncStorage),
  });
} catch {
  // Auth already initialized (hot reload)
  auth = getAuth(app);
}

const db = getFirestore(app);

export { app, auth, db };
