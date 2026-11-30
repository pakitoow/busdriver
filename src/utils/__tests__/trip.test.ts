import type { Stop } from '@/types/models';

import { computeTripProgress, distanceMeters } from '../trip';

const at = (h: number, m: number) => new Date(2026, 10, 2, h, m).toISOString();

function stop(
  position: number,
  time: [number, number],
  status: Stop['status'],
  servedAt?: string
): Stop {
  return {
    id: String(position),
    position,
    name: `Arrêt ${position}`,
    scheduledAt: at(...time),
    status,
    servedAt,
    isTerminus: position === 1 || position === 4,
    coords: { latitude: 33.59 - position * 0.01, longitude: -7.62 + position * 0.01 },
  };
}

const stops: Stop[] = [
  stop(1, [7, 30], 'served', at(7, 30)),
  stop(2, [7, 35], 'served', at(7, 35)),
  stop(3, [7, 45], 'next'),
  stop(4, [7, 55], 'upcoming'),
];

describe('distanceMeters', () => {
  it('computes great-circle distances', () => {
    const a = { latitude: 33.5951, longitude: -7.6188 };
    expect(distanceMeters(a, a)).toBe(0);
    // 0.01° of latitude ≈ 1.11 km
    expect(distanceMeters(a, { ...a, latitude: a.latitude + 0.01 })).toBeCloseTo(1112, -1);
  });
});

describe('computeTripProgress', () => {
  it('finds the next stop and progress ("Arrêt 3 sur 4")', () => {
    const p = computeTripProgress(stops, new Date(2026, 10, 2, 7, 42));
    expect(p.nextStop?.name).toBe('Arrêt 3');
    expect(p.nextIndex).toBe(3);
    expect(p.servedCount).toBe(2);
    expect(p.total).toBe(4);
    expect(p.ratio).toBe(0.5);
    expect(p.minutesToNext).toBe(3);
    expect(p.punctuality).toEqual({ kind: 'on_time' });
    expect(p.metersToNext).toBeNull();
    // Without GPS, the bus is drawn at the last served stop.
    expect(p.busPosition).toEqual(stops[1].coords);
  });

  it('uses the GPS position for the distance', () => {
    const gps = {
      latitude: stops[2].coords.latitude + 0.0077,
      longitude: stops[2].coords.longitude,
    };
    const p = computeTripProgress(stops, new Date(2026, 10, 2, 7, 42), gps);
    expect(p.metersToNext).toBeGreaterThan(800);
    expect(p.metersToNext).toBeLessThan(900);
    expect(p.busPosition).toBe(gps);
  });

  it('reports a delay when the next stop is overdue', () => {
    const p = computeTripProgress(stops, new Date(2026, 10, 2, 7, 49));
    expect(p.punctuality).toEqual({ kind: 'late', minutes: 4 });
    expect(p.minutesToNext).toBe(0);
  });

  it('reports a delay from the last served stop', () => {
    const late = [...stops];
    late[1] = stop(2, [7, 35], 'served', at(7, 41));
    const p = computeTripProgress(late, new Date(2026, 10, 2, 7, 42));
    expect(p.punctuality).toEqual({ kind: 'late', minutes: 6 });
  });

  it('handles a finished trip', () => {
    const done = stops.map((s) => ({ ...s, status: 'served' as const, servedAt: s.scheduledAt }));
    const p = computeTripProgress(done, new Date(2026, 10, 2, 8, 0));
    expect(p.nextStop).toBeNull();
    expect(p.nextIndex).toBeNull();
    expect(p.ratio).toBe(1);
    expect(p.minutesToNext).toBeNull();
  });
});
