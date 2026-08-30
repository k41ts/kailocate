
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  updateProfile,
  sendPasswordResetEmail,
  GoogleAuthProvider,
  EmailAuthProvider,
  reauthenticateWithCredential,
  verifyBeforeUpdateEmail,
  signInWithCredential,
  linkWithCredential,
  unlink,
} from 'firebase/auth';
import { auth } from '../firebase/config';
import { DEFAULT_TRACKING_MODE } from './locationTask';
import { signOutFromGoogle } from './googleAuth';
import {
  createUserProfile,
  getUserProfile,
  generateUniqueShareCode,
  updateDisplayName,
  updateEmail as updateProfileEmail,
} from './userService';

export const GOOGLE_PROVIDER_ID = 'google.com';
export const PASSWORD_PROVIDER_ID = 'password';

/** One sign-in method attached to the account. */
export interface LinkedProvider {
  providerId: string;
  /** The address that method signs in with; a Google link may carry its own. */
  email: string | null;
}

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
 * Sign out the current user, releasing the native Google session as well so the
 * account picker comes back on the next sign-in.
 */
export async function signOut(): Promise<void> {
  await signOutFromGoogle();
  await firebaseSignOut(auth);
}

/** Which providers the account can sign in with, e.g. `password`, `google.com`. */
export function getSignInProviders(): string[] {
  return getLinkedProviders().map((entry) => entry.providerId);
}

/** The sign-in methods attached to the account, each with the address it uses. */
export function getLinkedProviders(): LinkedProvider[] {
  return (
    auth.currentUser?.providerData.map((entry) => ({
      providerId: entry.providerId,
      email: entry.email,
    })) ?? []
  );
}

/**
 * Attach a Google account to the account that is already signed in, so the same
 * KaiLocate profile can be reached from either method.
 */
export async function linkGoogleAccount(idToken: string): Promise<void> {
  const user = auth.currentUser;
  if (!user) throw new Error('Kamu belum masuk.');

  const credential = GoogleAuthProvider.credential(idToken);
  await linkWithCredential(user, credential);
  await user.reload();
}

/**
 * Attach an email/password method, using the address the account already has.
 *
 * This is what makes unlinking Google possible for an account that was created
 * through Google: a provider can only be removed once another one remains.
 */
export async function linkPasswordAccount(password: string): Promise<void> {
  const user = auth.currentUser;
  if (!user?.email) throw new Error('Akun ini tidak punya email untuk dipakai.');

  const credential = EmailAuthProvider.credential(user.email, password);
  await linkWithCredential(user, credential);
  await user.reload();
}

/**
 * Detach a sign-in method.
 *
 * Refuses to remove the last one, which would leave the account unreachable —
 * Firebase itself allows this, so the guard has to live here.
 */
export async function unlinkAccountProvider(providerId: string): Promise<void> {
  const user = auth.currentUser;
  if (!user) throw new Error('Kamu belum masuk.');
  if (getSignInProviders().length <= 1) {
    throw new Error(
      'Ini satu-satunya cara masuk ke akunmu. Tambahkan metode lain dulu.'
    );
  }

  await unlink(user, providerId);
  if (providerId === GOOGLE_PROVIDER_ID) await signOutFromGoogle();
  await user.reload();
}

/**
 * Rename the signed-in user everywhere their name is read from: the Auth record
 * feeds Google-linked sessions, the Firestore profile feeds the friends list.
 */
export async function changeDisplayName(displayName: string): Promise<void> {
  const user = auth.currentUser;
  if (!user) throw new Error('Kamu belum masuk.');

  await updateProfile(user, { displayName });
  await updateDisplayName(user.uid, displayName);
}

/**
 * Start an email change for a password account.
 *
 * Firebase requires a recent login before touching the email, and it only
 * swaps the address once the user opens the link sent to the new inbox — so
 * this returns after sending, and the profile document is reconciled on the
 * next sign-in rather than here.
 */
export async function changeEmail(
  newEmail: string,
  currentPassword: string
): Promise<void> {
  const user = auth.currentUser;
  if (!user?.email) throw new Error('Kamu belum masuk.');

  const credential = EmailAuthProvider.credential(user.email, currentPassword);
  await reauthenticateWithCredential(user, credential);
  await verifyBeforeUpdateEmail(user, newEmail);
}

/**
 * Copy the Auth email onto the profile document when the two have drifted,
 * which is what happens after a verified email change lands.
 */
export async function syncProfileEmail(
  uid: string,
  authEmail: string | null,
  profileEmail: string | undefined
): Promise<boolean> {
  if (!authEmail || authEmail === profileEmail) return false;
  await updateProfileEmail(uid, authEmail);
  return true;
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
