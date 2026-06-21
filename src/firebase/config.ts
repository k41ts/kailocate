// ===========================
// Firebase Configuration
// ===========================
// 
// INSTRUCTIONS:
// 1. Go to https://console.firebase.google.com/
// 2. Create a new project (or use existing)
// 3. Add a Web App to your project
// 4. Copy the config object below
// 5. Enable Email/Password in Authentication → Sign-in method
// 6. Create Cloud Firestore database (Start in Test Mode)
//

import { initializeApp, getApps } from 'firebase/app';
import { initializeAuth, getAuth } from 'firebase/auth';
// @ts-ignore - React Native persistence adapter
import { getReactNativePersistence as getRNPersistence } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import AsyncStorage from '@react-native-async-storage/async-storage';

// ⚠️ Replace with your Firebase project config
const firebaseConfig = {
  apiKey: "AIzaSyBlau-OvErCU3YsdLEkTDeEwmyW-qy4C-Y",
  authDomain: "kailocate.firebaseapp.com",
  projectId: "kailocate",
  storageBucket: "kailocate.firebasestorage.app",
  messagingSenderId: "881496847703",
  appId: "1:881496847703:web:ebb3a5fb8ed06722b97a12",
  measurementId: "G-947YRT9JK0"
};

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

// Initialize Firestore
const db = getFirestore(app);

export { app, auth, db };
