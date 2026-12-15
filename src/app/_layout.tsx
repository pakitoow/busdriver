import {
  PlusJakartaSans_500Medium,
  PlusJakartaSans_700Bold,
  PlusJakartaSans_800ExtraBold,
  useFonts,
} from '@expo-google-fonts/plus-jakarta-sans';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { colors } from '@/constants/theme';
import { TripProvider } from '@/features/trajet/trip-context';
import { SessionProvider, useSession } from '@/providers/session-provider';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    PlusJakartaSans_500Medium,
    PlusJakartaSans_700Bold,
    PlusJakartaSans_800ExtraBold,
  });

  if (!fontsLoaded && !fontError) return null;

  return (
    <GestureHandlerRootView style={styles.root}>
      <SessionProvider>
        <TripProvider>
          <StatusBar style="dark" />
          <RootNavigator />
        </TripProvider>
      </SessionProvider>
    </GestureHandlerRootView>
  );
}

/**
 * Navigation map (see README "Écrans"):
 *   logged out → login
 *   logged in  → location-permission (once) → (tabs)
 *   full-screen flows without tab bar: vehicle-check, fin-service, incident-report
 */
function RootNavigator() {
  const { driver, isRestoring, locationPromptDone } = useSession();
  const isLoggedIn = !!driver;

  // Keep the splash screen until the saved session is restored (no login flash).
  useEffect(() => {
    if (!isRestoring) SplashScreen.hideAsync();
  }, [isRestoring]);

  if (isRestoring) return null;

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.fond },
        animation: 'ios_from_right',
      }}>
      <Stack.Protected guard={!isLoggedIn}>
        <Stack.Screen name="login" options={{ animation: 'fade' }} />
      </Stack.Protected>

      <Stack.Protected guard={isLoggedIn && !locationPromptDone}>
        <Stack.Screen name="location-permission" options={{ animation: 'fade' }} />
      </Stack.Protected>

      <Stack.Protected guard={isLoggedIn && locationPromptDone}>
        <Stack.Screen name="(tabs)" options={{ animation: 'fade' }} />
        <Stack.Screen name="service/[id]" />
        <Stack.Screen name="vehicle-check" />
        <Stack.Screen
          name="fin-service"
          options={{ animation: 'slide_from_bottom', gestureEnabled: false }}
        />
        <Stack.Screen
          name="incident-report"
          options={{ presentation: 'modal', animation: 'slide_from_bottom' }}
        />
      </Stack.Protected>
    </Stack>
  );
}

const styles = StyleSheet.create({ root: { flex: 1 } });
