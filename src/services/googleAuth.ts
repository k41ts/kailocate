import Constants from 'expo-constants';
import {
  GoogleSignin,
  statusCodes,
} from '@react-native-google-signin/google-signin';

GoogleSignin.configure({
  webClientId: Constants.expoConfig?.extra?.googleWebClientId,
});

export { GoogleSignin };

/**
 * Drop the cached Google account.
 *
 * Signing out of Firebase alone leaves the native Google session intact, so the
 * next tap on "Masuk dengan Google" silently returns the same account and there
 * is no way to switch to another one. Clearing it here brings the picker back.
 */
export async function signOutFromGoogle(): Promise<void> {
  try {
    await GoogleSignin.signOut();
  } catch (err) {
    // Nothing was signed in natively; Firebase sign-out still has to proceed.
    console.log('[KaiLocate] Google sign-out skipped:', err);
  }
}

/**
 * Obtain a fresh Google ID token, or null when the user backed out of the
 * picker — a cancellation is a normal outcome here, not a failure to report.
 *
 * `forcePicker` clears the cached account first. Google otherwise hands back
 * whoever signed in last without showing a chooser, which makes it impossible
 * to attach a second Gmail to an existing account.
 */
export async function getGoogleIdToken(
  forcePicker = false
): Promise<string | null> {
  if (forcePicker) await signOutFromGoogle();

  try {
    await GoogleSignin.hasPlayServices();
    const result = await GoogleSignin.signIn();
    const idToken = result.data?.idToken;
    if (!idToken) throw new Error('Google tidak mengembalikan token identitas.');
    return idToken;
  } catch (err: any) {
    if (
      err?.code === statusCodes.SIGN_IN_CANCELLED ||
      err?.code === statusCodes.IN_PROGRESS
    ) {
      return null;
    }
    if (err?.code === statusCodes.PLAY_SERVICES_NOT_AVAILABLE) {
      throw new Error('Google Play Services tidak tersedia.');
    }
    throw err;
  }
}
