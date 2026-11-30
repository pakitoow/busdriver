import Constants from 'expo-constants';
import { Platform } from 'react-native';

const API_PORT = 3000;

/**
 * Base URL of the BusDriver API.
 * 1. EXPO_PUBLIC_API_URL if set (e.g. in .env.local) — required for builds.
 * 2. In development: same machine as the Expo dev server, port 3000
 *    (works on a phone with Expo Go on the same Wi-Fi, and on emulators).
 */
function resolveApiUrl(): string {
  const fromEnv = process.env.EXPO_PUBLIC_API_URL;
  if (fromEnv) return fromEnv.replace(/\/$/, '');

  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    return `${window.location.protocol}//${window.location.hostname}:${API_PORT}/api`;
  }

  // hostUri looks like "192.168.1.20:8081"
  const host = Constants.expoConfig?.hostUri?.split(':')[0];
  if (host) return `http://${host}:${API_PORT}/api`;

  return Platform.OS === 'android'
    ? `http://10.0.2.2:${API_PORT}/api` // Android emulator → host machine
    : `http://localhost:${API_PORT}/api`;
}

export const API_URL = resolveApiUrl();
