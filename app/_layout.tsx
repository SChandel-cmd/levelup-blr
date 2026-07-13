import { useEffect, useRef, useState } from 'react';
import { Stack, useRouter, useSegments } from 'expo-router';
import * as Notifications from 'expo-notifications';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { useFonts } from 'expo-font';
import {
  SpaceGrotesk_400Regular,
  SpaceGrotesk_500Medium,
  SpaceGrotesk_600SemiBold,
  SpaceGrotesk_700Bold,
} from '@expo-google-fonts/space-grotesk';
import { SpaceMono_400Regular } from '@expo-google-fonts/space-mono';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { QueryClientProvider } from '@tanstack/react-query';
import { queryClient } from '@/api/queryClient';
import { AuthProvider, useAuth } from '@/auth/AuthProvider';
import { colors } from '@/theme';
import { SplashLoader, AlertHost } from '@/components';

SplashScreen.preventAutoHideAsync();

// The workout notification must always be shown — expo-notifications calls this handler
// even when the app is technically "backgrounded" at the React Native layer, because the
// native foreground check fires before the OS has fully backgrounded the app.
Notifications.setNotificationHandler({
  handleNotification: async (notification) => {
    const isWorkout = notification.request.content.data?.screen === '/workout/active';
    return {
      shouldShowAlert: isWorkout,
      shouldPlaySound: false,
      shouldSetBadge: false,
      shouldShowBanner: isWorkout,
      shouldShowList: isWorkout,
    };
  },
});

/**
 * Redirects based on auth + onboarding state:
 *  - no session            → /sign-in
 *  - session, not onboarded → /onboarding/profile-setup
 *  - session, onboarded     → /(tabs)/home
 */
function AuthGate() {
  const { session, profile, loading, profileLoading } = useAuth();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    if (loading || profileLoading) return;

    const inAuthGroup = segments[0] === 'sign-in';
    const inOnboarding = segments[0] === 'onboarding';

    if (!session) {
      if (!inAuthGroup) router.replace('/sign-in');
      return;
    }

    // Signed in but no profile row yet (new user or profile fetch pending) → onboarding.
    if (!profile?.onboarded) {
      if (!inOnboarding) router.replace('/onboarding/profile-setup');
      return;
    }

    if (inAuthGroup || inOnboarding) {
      router.replace('/(tabs)/home');
    }
  }, [session, profile, loading, profileLoading, segments, router]);

  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg }, animation: 'fade', animationDuration: 200 }}>
      <Stack.Screen name="sign-in" />
      <Stack.Screen name="onboarding/profile-setup" />
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="workout/check-in" options={{ presentation: 'modal' }} />
      <Stack.Screen name="workout/active" />
      <Stack.Screen name="workout/complete" options={{ presentation: 'modal' }} />
      <Stack.Screen name="skills" />
      <Stack.Screen name="avatar" />
      <Stack.Screen name="trophies" />
      <Stack.Screen name="parameters" />
    </Stack>
  );
}

export default function RootLayout() {
  const router = useRouter();

  // Navigate back to the active workout when the user taps the notification
  useEffect(() => {
    const sub = Notifications.addNotificationResponseReceivedListener((response) => {
      const screen = response.notification.request.content.data?.screen;
      if (screen === '/workout/active') {
        router.push('/workout/active');
      }
    });
    return () => sub.remove();
  }, [router]);

  const [fontsLoaded] = useFonts({
    SpaceGrotesk_400Regular,
    SpaceGrotesk_500Medium,
    SpaceGrotesk_600SemiBold,
    SpaceGrotesk_700Bold,
    SpaceMono_400Regular,
  });

  // Animate a fake progress counter during the cold-boot splash (1A).
  const [bootPct, setBootPct] = useState(4);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    timerRef.current = setInterval(() => {
      setBootPct(p => {
        if (p >= 100) {
          if (timerRef.current) clearInterval(timerRef.current);
          return 100;
        }
        return p + 2;
      });
    }, 80);
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, []);

  useEffect(() => {
    if (fontsLoaded) SplashScreen.hideAsync();
  }, [fontsLoaded]);

  if (!fontsLoaded) {
    return (
      <GestureHandlerRootView style={{ flex: 1 }}>
        <SafeAreaProvider>
          <StatusBar style="light" />
          <SplashLoader pct={bootPct} />
        </SafeAreaProvider>
      </GestureHandlerRootView>
    );
  }

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <QueryClientProvider client={queryClient}>
          <AuthProvider>
            <StatusBar style="light" />
            <AuthGate />
            <AlertHost />
          </AuthProvider>
        </QueryClientProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
