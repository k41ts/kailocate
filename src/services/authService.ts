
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
import { DEFAULT_TRACKING_MODE } from './locationTask';
import {
  createUserProfile,
  getUserProfile,
  generateUniqueShareCode,
} from './userService';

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

  await updateProfile(user, { displayName });

  // Generate unique share code
  const shareCode = await generateUniqueShareCode();

  await createUserProfile(user.uid, {
    displayName,
    email,
    shareCode,
    isLocationSharingEnabled: true,
    trackingMode: DEFAULT_TRACKING_MODE,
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
 * Sign in with a Google ID token, creating the Firestore profile on first login.
 *
 * A profile failure is rethrown rather than logged: without it the account has no
 * share code and the app cannot function, so the caller must be able to report it.
 */
export async function signInWithGoogleCredential(idToken: string): Promise<void> {
  const credential = GoogleAuthProvider.credential(idToken);
  const userCredential = await signInWithCredential(auth, credential);
  const user = userCredential.user;

  const profile = await getUserProfile(user.uid);
  if (profile) return;

  await createUserProfile(user.uid, {
    displayName: user.displayName || 'Google User',
    email: user.email || '',
    shareCode: await generateUniqueShareCode(),
    isLocationSharingEnabled: true,
    trackingMode: DEFAULT_TRACKING_MODE,
    createdAt: Date.now(),
  });
}
