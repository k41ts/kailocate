// ===========================
// Auth Service
// ===========================

import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  updateProfile,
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
