import { useState } from 'react';
import { Platform } from 'react-native';
import Constants from 'expo-constants';

function getWebClientId(): string | undefined {
  const fromEnv = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID;
  const fromExtra = Constants.expoConfig?.extra?.googleWebClientId as string | undefined;
  const id = fromEnv || fromExtra;
  return id && id.length > 0 ? id : undefined;
}

function formatSignInError(e: unknown): string {
  const err = e as { code?: string; message?: string };
  const code = err?.code ?? '';
  const message = err?.message ?? (e instanceof Error ? e.message : 'Sign-in failed. Try again.');
  const codeLine = code ? `\n\nError code: ${code}` : '';

  if (code === '10' || message.toLowerCase().includes('developer_error')) {
    return [
      'Google DEVELOPER_ERROR (code 10)',
      'Google does not recognize this APK. Fix in Google Cloud → Credentials:',
      '• Create Android OAuth client (not Web)',
      '• Package: com.levelupbeta.app',
      '• SHA-1: 5E:8F:16:06:2E:A3:CD:2C:4A:0D:54:78:76:BA:A6:F3:8C:AB:F6:25',
      '• Same GCP project as Web client rfs6pav6…',
      `Raw message: ${message}`,
      codeLine,
    ]
      .filter(Boolean)
      .join('\n');
  }

  return `${message}${codeLine}`;
}

/** Native Google Sign-in → Supabase. */
export function useGoogleAuth() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const signIn = async () => {
    setError(null);
    setBusy(true);
    try {
      const WEB_CLIENT_ID = getWebClientId();
      if (!WEB_CLIENT_ID) {
        throw new Error(
          'Missing EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID. Run: cd android && ./gradlew clean assembleRelease',
        );
      }

      const IOS_CLIENT_ID = process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID;

      const {
        GoogleSignin,
        isSuccessResponse,
        isCancelledResponse,
      } = await import('@react-native-google-signin/google-signin');
      const { supabase } = await import('@/lib/supabase');

      GoogleSignin.configure({
        webClientId: WEB_CLIENT_ID,
        ...(Platform.OS === 'ios' && IOS_CLIENT_ID && !IOS_CLIENT_ID.startsWith('xxxx')
          ? { iosClientId: IOS_CLIENT_ID }
          : {}),
        scopes: ['profile', 'email'],
      });

      if (Platform.OS === 'android') {
        await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
      }

      const response = await GoogleSignin.signIn();

      if (isCancelledResponse(response)) return;

      if (!isSuccessResponse(response)) {
        throw new Error('Google sign-in did not complete. Try again.');
      }

      let idToken = response.data.idToken;
      if (!idToken) {
        // Android sometimes omits idToken on the sign-in response; fetch it explicitly.
        const tokens = await GoogleSignin.getTokens();
        idToken = tokens.idToken;
      }
      if (!idToken) {
        throw new Error(
          'No ID token from Google. Check that EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID is the Web client (not Android).',
        );
      }

      const { data, error: sbError } = await supabase.auth.signInWithIdToken({
        provider: 'google',
        token: idToken,
      });
      if (sbError) throw sbError;
      if (!data.session) {
        throw new Error('Signed in with Google but no Supabase session was returned.');
      }
    } catch (e: unknown) {
      console.error('[google-sign-in]', e);
      setError(formatSignInError(e));
    } finally {
      setBusy(false);
    }
  };

  return { signIn, busy, error };
}
