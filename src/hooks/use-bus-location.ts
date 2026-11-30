import * as Location from 'expo-location';
import { useEffect, useState } from 'react';

import type { Coordinates } from '@/types/models';

export type BusLocation = {
  coords: Coordinates | null;
  /** 'pending' until the permission is known. */
  status: 'pending' | 'active' | 'denied' | 'unavailable';
};

/**
 * Follows the device position while `enabled` (foreground only, during a service).
 * Asks for the permission if the driver hasn't answered yet.
 */
export function useBusLocation(enabled: boolean): BusLocation {
  const [state, setState] = useState<BusLocation>({ coords: null, status: 'pending' });

  useEffect(() => {
    if (!enabled) return;
    let subscription: Location.LocationSubscription | undefined;
    let cancelled = false;

    (async () => {
      try {
        let permission = await Location.getForegroundPermissionsAsync();
        if (permission.status === 'undetermined') {
          permission = await Location.requestForegroundPermissionsAsync();
        }
        if (permission.status !== 'granted') {
          if (!cancelled) setState({ coords: null, status: 'denied' });
          return;
        }
        const sub = await Location.watchPositionAsync(
          { accuracy: Location.Accuracy.High, distanceInterval: 15, timeInterval: 5000 },
          ({ coords }) =>
            setState({
              coords: { latitude: coords.latitude, longitude: coords.longitude },
              status: 'active',
            }),
          () => setState((prev) => ({ ...prev, status: 'unavailable' }))
        );
        if (cancelled) sub.remove();
        else subscription = sub;
      } catch {
        if (!cancelled) setState({ coords: null, status: 'unavailable' });
      }
    })();

    return () => {
      cancelled = true;
      subscription?.remove();
    };
  }, [enabled]);

  return state;
}
