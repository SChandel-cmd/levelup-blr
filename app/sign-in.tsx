import React from 'react';
import { ScrollView, View, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Text, Button, Kicker, AuthLoadingScreen } from '@/components';
import { useGoogleAuth } from '@/auth/useGoogleAuth';
// DEV_ADMIN_LOGIN_START — uncomment to restore admin login (also src/auth/devAdminLogin.ts)
// import { DEV_ADMIN_LOGIN_ENABLED, useDevAdminLogin } from '@/auth/devAdminLogin';
// DEV_ADMIN_LOGIN_END
import { colors, space, border } from '@/theme';

// Screen 01 — Sign In · Google-only authentication.
export default function SignIn() {
  const { signIn, busy, error } = useGoogleAuth();
  // DEV_ADMIN_LOGIN_START — uncomment to restore
  // const devAdmin = useDevAdminLogin();
  // const isBusy = busy || (DEV_ADMIN_LOGIN_ENABLED && devAdmin.busy);
  // const displayError = error ?? (DEV_ADMIN_LOGIN_ENABLED ? devAdmin.error : null);
  // DEV_ADMIN_LOGIN_END
  const isBusy = busy;
  const displayError = error;

  if (isBusy) return <AuthLoadingScreen email="" />;

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.top}>
        <Kicker>Level Up</Kicker>
        <Text variant="hero" style={styles.title}>
          LEVEL{'\n'}UP
        </Text>
        <Text variant="body" color={colors.textMuted} style={styles.tagline}>
          A gamified strength-training app. Log workouts, level up your avatar,
          and climb the leaderboard.
        </Text>
      </View>

      <View style={styles.bottom}>
        <View style={styles.divider} />
        <Button
          label="Continue with Google"
          onPress={signIn}
          variant="accent"
          icon={<GoogleGlyph />}
        />
        {/* DEV_ADMIN_LOGIN_START — uncomment to restore
        {DEV_ADMIN_LOGIN_ENABLED ? (
          <Button
            label="Admin login"
            onPress={devAdmin.signIn}
            variant="outline"
          />
        ) : null}
        DEV_ADMIN_LOGIN_END */}
        {displayError ? (
          <ScrollView style={styles.errorScroll} nestedScrollEnabled>
            <Text variant="small" color={colors.danger} style={styles.error}>
              {displayError}
            </Text>
          </ScrollView>
        ) : (
          <Text variant="label" color={colors.textFaint} style={styles.legal}>
            By continuing you agree to the terms of service
          </Text>
        )}
      </View>
    </SafeAreaView>
  );
}

/** Tiny monochrome "G" chip so we don't ship Google brand assets. */
function GoogleGlyph() {
  return (
    <View style={styles.glyph}>
      <Text variant="label" color={colors.accent} style={styles.glyphText}>
        G
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg, justifyContent: 'space-between' },
  top: { paddingHorizontal: space.xl, paddingTop: space.xxxl },
  title: { marginTop: space.lg, marginBottom: space.xl },
  tagline: { maxWidth: 300 },
  bottom: { paddingHorizontal: space.xl, paddingBottom: space.xxl, gap: space.lg },
  divider: { height: border.thick, backgroundColor: colors.accent, width: 48 },
  error: { textAlign: 'left' },
  errorScroll: { maxHeight: 200 },
  legal: { textAlign: 'center', fontSize: 10 },
  glyph: {
    width: 20,
    height: 20,
    borderWidth: border.thick,
    borderColor: colors.accentText,
    alignItems: 'center',
    justifyContent: 'center',
  },
  glyphText: { fontSize: 11, color: colors.accentText },
});
