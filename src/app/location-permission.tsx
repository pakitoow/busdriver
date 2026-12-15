import * as Location from 'expo-location';

import LocationScreen from '@/screens/LocationScreen';
import { useSession } from '@/providers/session-provider';

/** Maquette page 2 — Activez la localisation (écran de nihal). Affiché une fois après la connexion. */
export default function LocationPermissionRoute() {
  const { completeLocationPrompt } = useSession();

  const onAuthorize = async () => {
    try {
      await Location.requestForegroundPermissionsAsync();
    } finally {
      completeLocationPrompt();
    }
  };

  return <LocationScreen onAuthorize={onAuthorize} onBackToLogin={completeLocationPrompt} />;
}
