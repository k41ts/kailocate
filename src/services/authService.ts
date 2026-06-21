// ===========================
// Auth Service
// ===========================

import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  updateProfile,
  sendPasswordResetEmail,
  GoogleAuthProvider,
  signInWithCredential,
} from 'firebase/auth';
import { auth } from '../firebase/config';
import { createUserProfile } from './userService';
import { generateShareCode } from '../utils/generateShareCode';

/**
 * Register a new user with email, password, and display name.
 * Also creates the Firestore user profile with a unique share code.
 */
export async function signUp(
  email: string,
  password: string,
  displayName: string
): Promise<void> {
  const credential = await createUserWithEmailAndPassword(auth, email, password);
  const user = credential.user;

  // Update Firebase Auth profile
  await updateProfile(user, { displayName });

  // Generate unique share code
  const shareCode = generateShareCode();

  // Create Firestore user profile
  await createUserProfile(user.uid, {
    displayName,
    email,
    shareCode,
    isLocationSharingEnabled: true,
    createdAt: Date.now(),
  });
}

/**
 * Sign in an existing user with email and password.
 */
export async function signIn(email: string, password: string): Promise<void> {
  await signInWithEmailAndPassword(auth, email, password);
}

/**
 * Sign out the current user.
 */
export async function signOut(): Promise<void> {
  await firebaseSignOut(auth);
}

/**
 * Send a password reset email.
 */
export async function resetPassword(email: string): Promise<void> {
  await sendPasswordResetEmail(auth, email);
}

/**
 * Sign in with Google Credential.
 */
export async function signInWithGoogleCredential(idToken: string): Promise<void> {
  const credential = GoogleAuthProvider.credential(idToken);
  const userCredential = await signInWithCredential(auth, credential);
  const user = userCredential.user;

  // If this is a new user, they won't have a profile yet
  // We can check if profile exists, if not create one
  try {
    const { getUserProfile } = await import('./userService');
    const profile = await getUserProfile(user.uid);
    if (!profile) {
      const { generateShareCode } = await import('../utils/generateShareCode');
      await createUserProfile(user.uid, {
        displayName: user.displayName || 'Google User',
        email: user.email || '',
        shareCode: generateShareCode(),
        isLocationSharingEnabled: true,
        createdAt: Date.now(),
      });
    }
  } catch (err) {
    console.error('Error handling Google sign in profile:', err);
  }
}
