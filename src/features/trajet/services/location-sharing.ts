/**
 * Partage de la position du bus.
 *
 * Pour l'instant tout reste côté front : `publish` mémorise la dernière position
 * et notifie les abonnés locaux. Quand l'API sera prête, remplacez le corps de
 * `publish` par l'envoi réseau (fetch, WebSocket…) — l'interface ne change pas.
 */

export type BusPosition = {
  busNumber: string;
  line: string;
  latitude: number;
  longitude: number;
  /** Cap en degrés (0 = nord). */
  heading: number;
  /** Prochain arrêt visé (index). */
  nextStopIndex: number;
  timestamp: number;
};

type Listener = (position: BusPosition) => void;

// Ancre fictive du repère de la carte stylisée.
const ORIGIN = { latitude: 36.8065, longitude: 10.1815 };
const DEG_PER_UNIT = 0.0001;

export function worldToLatLng(x: number, y: number) {
  return {
    latitude: ORIGIN.latitude - y * DEG_PER_UNIT,
    longitude: ORIGIN.longitude + x * DEG_PER_UNIT,
  };
}

let last: BusPosition | null = null;
const listeners = new Set<Listener>();

export const locationSharing = {
  async publish(position: BusPosition) {
    last = position;
    // TODO(api): POST /buses/{busNumber}/position
    listeners.forEach((listener) => listener(position));
  },
  getLast() {
    return last;
  },
  subscribe(listener: Listener) {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
};
