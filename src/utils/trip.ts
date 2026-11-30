/** Pure trip computations used by the Trajet and Itinéraire screens (unit-tested). */
import type { Coordinates, Stop } from '@/types/models';

const EARTH_RADIUS_M = 6_371_000;
const rad = (deg: number) => (deg * Math.PI) / 180;

/** Great-circle distance in meters. */
export function distanceMeters(a: Coordinates, b: Coordinates): number {
  const dLat = rad(b.latitude - a.latitude);
  const dLon = rad(b.longitude - a.longitude);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(rad(a.latitude)) * Math.cos(rad(b.latitude)) * Math.sin(dLon / 2) ** 2;
  return 2 * EARTH_RADIUS_M * Math.asin(Math.sqrt(h));
}

export type Punctuality = { kind: 'on_time' } | { kind: 'late'; minutes: number };

export type TripProgress = {
  nextStop: Stop | null;
  /** 1-based index of the next stop ("Arrêt 5 sur 14"). */
  nextIndex: number | null;
  servedCount: number;
  total: number;
  /** 0 → 1 */
  ratio: number;
  /** Scheduled minutes until the next stop (0 when due or overdue). */
  minutesToNext: number | null;
  /** Distance from the bus to the next stop, when the GPS position is known. */
  metersToNext: number | null;
  punctuality: Punctuality;
  /** Where to draw the bus: GPS position, else the last served stop. */
  busPosition: Coordinates | null;
};

/** A stop is considered late after this many minutes. */
const LATE_THRESHOLD_MIN = 2;

export function computeTripProgress(
  stops: Stop[],
  now: Date,
  gps?: Coordinates | null
): TripProgress {
  const served = stops.filter((s) => s.status === 'served');
  const nextIndex = stops.findIndex((s) => s.status === 'next');
  const nextStop = nextIndex >= 0 ? stops[nextIndex] : null;
  const lastServed = served[served.length - 1];

  // Delay = how late the last stop was served, or how overdue the next stop is now.
  const minutes = (from: string, to: Date | string) =>
    Math.round((new Date(to).getTime() - new Date(from).getTime()) / 60_000);
  const lastDelay = lastServed?.servedAt ? minutes(lastServed.scheduledAt, lastServed.servedAt) : 0;
  const overdue = nextStop ? minutes(nextStop.scheduledAt, now) : 0;
  const delay = Math.max(lastDelay, overdue);

  const busPosition = gps ?? lastServed?.coords ?? stops[0]?.coords ?? null;

  return {
    nextStop,
    nextIndex: nextStop ? nextIndex + 1 : null,
    servedCount: served.length,
    total: stops.length,
    ratio: stops.length ? served.length / stops.length : 0,
    minutesToNext: nextStop ? Math.max(0, -minutes(nextStop.scheduledAt, now)) : null,
    metersToNext: nextStop && gps ? distanceMeters(gps, nextStop.coords) : null,
    punctuality:
      delay >= LATE_THRESHOLD_MIN ? { kind: 'late', minutes: delay } : { kind: 'on_time' },
    busPosition,
  };
}
