import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { openDb } from '../src/db.ts';
import { pathLengthKm } from '../src/geo.ts';
import { ensureSchedule, ROUTES, seedAll } from '../src/seed.ts';
import { addDays } from '../src/time.ts';
import { MONDAY_0720 } from './helpers.ts';

const count = (db: ReturnType<typeof openDb>) =>
  (db.prepare('SELECT COUNT(*) AS n FROM services').get() as { n: number }).n;

describe('seed', () => {
  it('line 7 matches the mockup (14 stops, 55 min, about 18 km)', () => {
    const line7 = ROUTES.find((r) => r.id === 'L7-A')!;
    assert.equal(line7.stops.length, 14);
    assert.equal(line7.stops[0].name, 'Terminus Centre-ville');
    assert.equal(line7.stops[13].name, 'Campus universitaire');
    assert.equal(line7.stops[13].offset, 55);
    const km = pathLengthKm(line7.stops.map((s) => s.coords));
    assert.ok(km > 16 && km < 20, `${km} km`);
  });

  it('is idempotent and extends the planning as days pass', () => {
    const db = openDb(':memory:');
    seedAll(db, MONDAY_0720);
    const first = count(db);
    seedAll(db, MONDAY_0720);
    assert.equal(count(db), first);

    ensureSchedule(db, addDays(MONDAY_0720, 7));
    assert.ok(count(db) > first);
  });

  it('marks past services as done with consistent odometers', () => {
    const db = openDb(':memory:');
    seedAll(db, MONDAY_0720);
    const rows = db
      .prepare(
        `SELECT status, start_odometer_km AS s, end_odometer_km AS e, departure_at
         FROM services WHERE bus_number = '214' ORDER BY departure_at`
      )
      .all() as { status: string; s: number | null; e: number | null; departure_at: string }[];
    const past = rows.filter((r) => new Date(r.departure_at) < new Date(2026, 10, 2));
    assert.ok(past.length > 0);
    assert.ok(past.every((r) => r.status === 'done' && r.e! > r.s!));
    for (let i = 1; i < past.length; i++) assert.ok(past[i].s! >= past[i - 1].e!);
  });
});
