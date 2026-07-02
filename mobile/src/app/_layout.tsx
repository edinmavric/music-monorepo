import {
  Fraunces_500Medium_Italic, Fraunces_600SemiBold, Fraunces_900Black,
} from '@expo-google-fonts/fraunces';
import {
  Manrope_400Regular, Manrope_500Medium, Manrope_600SemiBold, Manrope_700Bold, Manrope_800ExtraBold,
} from '@expo-google-fonts/manrope';
import { QueryClientProvider } from '@tanstack/react-query';
import { useFonts } from 'expo-font';
import { Stack, useRouter, useSegments } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect } from 'react';
import { Platform, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ToastHost } from '../components/Toast';
import { queryClient } from '../lib/queryClient';
import { initPlayerEvents } from '../player/controller';
import { statsTracker } from '../stats/tracker';
import { useAuthStore } from '../stores/authStore';
import { useConsentStore } from '../stores/consentStore';
import { initConnectivity, stopConnectivity } from '../stores/connectivityStore';
import { palette } from '../theme';

SplashScreen.preventAutoHideAsync().catch(() => {});

export default function RootLayout() {
  const [fontsLoaded] = useFonts({
    Fraunces_600SemiBold,
    Fraunces_900Black,
    Fraunces_500Medium_Italic,
    Manrope_400Regular,
    Manrope_500Medium,
    Manrope_600SemiBold,
    Manrope_700Bold,
    Manrope_800ExtraBold,
  });
  const hydrated = useAuthStore((s) => s.hydrated);
  const accessToken = useAuthStore((s) => s.accessToken);
  const consentHydrated = useConsentStore((s) => s.hydrated);
  const acceptedVersion = useConsentStore((s) => s.acceptedVersion);
  const consentAccepted = useConsentStore((s) => s.isAccepted());
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    if (Platform.OS !== 'web') {
      initPlayerEvents();
      void statsTracker.init();
      initConnectivity();
    }
    return () => stopConnectivity();
  }, []);

  useEffect(() => {
    if (fontsLoaded && hydrated && consentHydrated) SplashScreen.hideAsync().catch(() => {});
  }, [fontsLoaded, hydrated, consentHydrated]);

  // Consent + session gate. First-run users must acknowledge how Resono sources
  // audio (the disclosure screen) before reaching auth or the app. After that,
  // unauthenticated users live in (auth); everyone else doesn't.
  useEffect(() => {
    if (!hydrated || !consentHydrated || !fontsLoaded) return;
    const onDisclosure = segments[0] === 'disclosure';
    const inAuth = segments[0] === '(auth)';

    if (!consentAccepted) {
      // First-run: nothing acknowledged yet → force the disclosure gate.
      if (!onDisclosure) router.replace('/disclosure');
      return;
    }
    // Accepted. The normal auth gate now applies. This also carries a just-
    // accepted first-run user (no token, sitting on /disclosure) to login,
    // while a review-mode viewer (opened from Settings, always signed in)
    // keeps their screen and dismisses it themselves via Back.
    if (!accessToken && !inAuth) router.replace('/(auth)/login');
    else if (accessToken && inAuth) router.replace('/(tabs)');
  }, [accessToken, hydrated, consentHydrated, consentAccepted, acceptedVersion, fontsLoaded, segments, router]);

  if (!fontsLoaded) return <View style={{ flex: 1, backgroundColor: palette.bg }} />;

  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        <View style={{ flex: 1, backgroundColor: palette.bg }}>
          <StatusBar style="light" />
          <Stack
            screenOptions={{
              headerShown: false,
              contentStyle: { backgroundColor: palette.bg },
              animation: 'slide_from_right',
            }}
          >
            <Stack.Screen name="disclosure" options={{ animation: 'fade', gestureEnabled: false }} />
            <Stack.Screen name="(auth)" />
            <Stack.Screen name="(tabs)" />
            <Stack.Screen name="player" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
            <Stack.Screen name="playlist/[id]" />
            <Stack.Screen name="shared/[code]" />
            <Stack.Screen name="settings" />
          </Stack>
          <ToastHost />
        </View>
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}
