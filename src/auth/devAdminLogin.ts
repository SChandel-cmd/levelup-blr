/**
 * DEV-ONLY admin login for Expo Go testing.
 *
 * TO REVERT:
 * 1. Delete this file
 * 2. Remove the DEV_ADMIN_LOGIN block in app/sign-in.tsx
 * 3. Remove DEV_ADMIN_LOGIN block in app.config.js
 * 4. Remove EXPO_PUBLIC_DEV_ADMIN_* and SUPABASE_SERVICE_ROLE_KEY from .env
 */
import { useState } from 'react';
import Constants from 'expo-constants';
import { createClient } from '@supabase/supabase-js';

export const DEV_ADMIN_LOGIN_ENABLED =
  __DEV__ && process.env.EXPO_PUBLIC_DEV_ADMIN_LOGIN === 'true';

const DEV_ADMIN_EMAIL =
  process.env.EXPO_PUBLIC_DEV_ADMIN_EMAIL ?? 'sarthakchandel12@gmail.com';

function getServiceRoleKey(): string | undefined {
  const fromExtra = Constants.expoConfig?.extra?.devSupabaseServiceRoleKey as
    | string
    | undefined;
  return fromExtra && fromExtra.length > 0 ? fromExtra : undefined;
}

/** One-tap sign-in as the dev admin user (bypasses Google OAuth in Expo Go). */
export function useDevAdminLogin() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const signIn = async () => {
    setError(null);
    setBusy(true);
    try {
      const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
      const serviceRoleKey = getServiceRoleKey();
      if (!url || !serviceRoleKey) {
        throw new Error(
          'Add SUPABASE_SERVICE_ROLE_KEY to .env (Supabase → Project Settings → API → service_role).',
        );
      }

      const admin = createClient(url, serviceRoleKey, {
        auth: { autoRefreshToken: false, persistSession: false },
      });
      const { supabase } = await import('@/lib/supabase');

      const { data: linkData, error: linkError } = await admin.auth.admin.generateLink({
        type: 'magiclink',
        email: DEV_ADMIN_EMAIL,
      });
      if (linkError) throw linkError;

      const tokenHash = linkData.properties?.hashed_token;
      if (!tokenHash) {
        throw new Error(`No auth user found for ${DEV_ADMIN_EMAIL}. Sign in with Google once first.`);
      }

      const { data: otpData, error: otpError } = await admin.auth.verifyOtp({
        token_hash: tokenHash,
        type: 'email',
      });
      if (otpError) throw otpError;
      if (!otpData.session) {
        throw new Error('Dev admin login did not return a session.');
      }

      const { error: sessionError } = await supabase.auth.setSession({
        access_token: otpData.session.access_token,
        refresh_token: otpData.session.refresh_token,
      });
      if (sessionError) throw sessionError;
    } catch (e: unknown) {
      console.error('[dev-admin-login]', e);
      setError(e instanceof Error ? e.message : 'Admin login failed.');
    } finally {
      setBusy(false);
    }
  };

  return { signIn, busy, error };
}
