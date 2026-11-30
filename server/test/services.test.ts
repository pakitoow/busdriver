import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { setup } from './helpers.ts';

const FULL_CHECK = {
  checkedItems: ['tires', 'brakes', 'lights', 'mirrors', 'doors_ramp', 'cleanliness'],
  fuelLevel: 'three_quarters',
};

/** Logs in and returns today's first service (Monday: 07:30 line 7, bus 214). */
async function firstServiceOfDay() {
  const ctx = setup();
  const token = await ctx.login();
  const res = await ctx.request('GET', `/services?from=${ctx.today()}`, { token });
  return { ...ctx, token, services: res.json, service: res.json[0] };
}

async function lastOdometer(ctx: Awaited<ReturnType<typeof firstServiceOfDay>>) {
  const row = ctx.db
    .prepare('SELECT MAX(end_odometer_km) AS km FROM services WHERE bus_number = ?')
    .get(ctx.service.busNumber) as { km: number };
  return row.km;
}

describe('planning', () => {
  it('returns the day services in order, as in the mockup', async () => {
    const { services } = await firstServiceOfDay();
    assert.equal(services.length, 3);
    assert.deepEqual(
      services.map((s: { line: string; from: string; busNumber: string }) => [
        s.line,
        s.from,
        s.busNumber,
      ]),
      [
        ['7', 'Centre-ville', '214'],
        ['7', 'Campus universitaire', '214'],
        ['3', 'Gare routière', '108'],
      ]
    );
    assert.equal(services[0].stopsCount, 14);
    assert.equal(services[0].status, 'planned');
    assert.equal(new Date(services[0].departureAt).getHours(), 7);
  });

  it('returns a whole week and validates the range', async () => {
    const { request, token } = await firstServiceOfDay();
    const week = await request('GET', '/services?from=2026-11-02&to=2026-11-08', { token });
    assert.equal(week.status, 200);
    assert.equal(week.json.length, 3 + 4 + 3 + 4 + 3 + 2); // Mon…Sat, Sunday off

    assert.equal((await request('GET', '/services?from=2026-13-40', { token })).status, 400);
    assert.equal(
      (await request('GET', '/services?from=2026-11-08&to=2026-11-02', { token })).status,
      400
    );
    assert.equal(
      (await request('GET', '/services?from=2026-01-01&to=2026-12-31', { token })).status,
      400
    );
    assert.equal((await request('GET', '/services', { token })).status, 400);
  });

  it('hides other drivers services', async () => {
    const { request, login, service } = await firstServiceOfDay();
    const other = await login('CH-2077');
    assert.equal((await request('GET', `/services/${service.id}`, { token: other })).status, 404);
    assert.equal(
      (await request('POST', `/services/${service.id}/start`, { token: other })).status,
      404
    );
  });

  it('builds the history from finished services', async () => {
    const { request, token } = await firstServiceOfDay();
    const res = await request('GET', '/me/history?days=3', { token });
    assert.equal(res.status, 200);
    assert.deepEqual(
      res.json.map((d: { date: string }) => d.date),
      ['2026-10-31', '2026-10-30', '2026-10-29']
    );
    assert.equal(res.json[1].servicesCount, 3); // Friday
    assert.ok(res.json[1].drivingMinutes > 100);
  });
});

describe('trip lifecycle', () => {
  it('refuses to start before the vehicle check', async () => {
    const { request, token, service } = await firstServiceOfDay();
    const res = await request('POST', `/services/${service.id}/start`, { token });
    assert.equal(res.status, 409);
    assert.equal(res.json.error.code, 'check_required');
  });

  it('requires all 6 check points and a plausible odometer', async () => {
    const ctx = await firstServiceOfDay();
    const { request, token, service } = ctx;
    const odometer = await lastOdometer(ctx);

    const incomplete = await request('POST', `/services/${service.id}/vehicle-check`, {
      token,
      body: {
        ...FULL_CHECK,
        checkedItems: ['tires', 'brakes', 'lights', 'mirrors'],
        odometerKm: odometer,
      },
    });
    assert.equal(incomplete.status, 422);
    assert.equal(incomplete.json.error.message, 'Encore 2 points à vérifier.');

    const tooLow = await request('POST', `/services/${service.id}/vehicle-check`, {
      token,
      body: { ...FULL_CHECK, odometerKm: odometer - 50 },
    });
    assert.equal(tooLow.status, 422);
    assert.equal(tooLow.json.error.code, 'odometer_too_low');

    const invalid = await request('POST', `/services/${service.id}/vehicle-check`, {
      token,
      body: { ...FULL_CHECK, odometerKm: 12.5 },
    });
    assert.equal(invalid.status, 400);

    const ok = await request('POST', `/services/${service.id}/vehicle-check`, {
      token,
      body: { ...FULL_CHECK, odometerKm: odometer + 2 },
    });
    assert.equal(ok.status, 200);
    assert.equal(ok.json.vehicleChecked, true);
    assert.equal(ok.json.startOdometerKm, odometer + 2);
  });

  it('runs a full service: check → start → stops → report → finish', async () => {
    const ctx = await firstServiceOfDay();
    const { request, token, service, advance } = ctx;
    const startKm = (await lastOdometer(ctx)) + 1;

    await request('POST', `/services/${service.id}/vehicle-check`, {
      token,
      body: { ...FULL_CHECK, odometerKm: startKm },
    });
    advance(10); // 07:30
    const started = await request('POST', `/services/${service.id}/start`, { token });
    assert.equal(started.status, 200);
    assert.equal(started.json.status, 'in_progress');
    // Idempotent: a retried request doesn't fail.
    assert.equal((await request('POST', `/services/${service.id}/start`, { token })).status, 200);

    const current = await request('GET', '/services/current', { token });
    assert.equal(current.json.id, service.id);

    // Only one service at a time.
    const second = ctx.services[1];
    await request('POST', `/services/${second.id}/vehicle-check`, {
      token,
      body: { ...FULL_CHECK, odometerKm: startKm },
    });
    const conflict = await request('POST', `/services/${second.id}/start`, { token });
    assert.equal(conflict.status, 409);
    assert.equal(conflict.json.error.code, 'already_in_progress');

    let stops = (await request('GET', `/services/${service.id}/stops`, { token })).json;
    assert.equal(stops.length, 14);
    assert.equal(stops[0].status, 'served'); // departure terminus
    assert.equal(stops[1].status, 'next');
    assert.equal(stops[1].name, 'Hôtel de ville');
    assert.ok(stops[0].isTerminus && stops[13].isTerminus);
    assert.equal(typeof stops[5].coords.latitude, 'number');

    // A double tap can't skip a stop.
    const wrong = await request('POST', `/services/${service.id}/stops/5/serve`, { token });
    assert.equal(wrong.status, 409);
    assert.equal(wrong.json.error.code, 'stop_mismatch');

    for (let position = 2; position <= 14; position++) {
      advance(4);
      const res = await request('POST', `/services/${service.id}/stops/${position}/serve`, {
        token,
      });
      assert.equal(res.status, 200, `serve stop ${position}`);
      stops = res.json;
    }
    assert.ok(stops.every((s: { status: string }) => s.status === 'served'));
    assert.equal(
      (await request('POST', `/services/${service.id}/stops/15/serve`, { token })).status,
      409
    );

    const position = await request('POST', `/services/${service.id}/position`, {
      token,
      body: { latitude: 33.55, longitude: -7.5 },
    });
    assert.equal(position.status, 204);

    await request('POST', '/incidents', { token, body: { type: 'delay' } });

    const preview = await request('GET', `/services/${service.id}/report`, { token });
    assert.equal(preview.status, 200);
    assert.equal(preview.json.status, 'in_progress');
    assert.equal(preview.json.stopsServed, 14);
    assert.equal(preview.json.stopsTotal, 14);
    assert.equal(preview.json.durationMinutes, 52); // 07:30 → 08:22
    assert.equal(preview.json.arrivalDelayMinutes, -3); // scheduled 08:25
    assert.equal(preview.json.incidentsCount, 1);
    assert.ok(preview.json.distanceKm > 15 && preview.json.distanceKm < 22);

    const tooLow = await request('POST', `/services/${service.id}/finish`, {
      token,
      body: { endOdometerKm: startKm - 1 },
    });
    assert.equal(tooLow.status, 422);

    const finished = await request('POST', `/services/${service.id}/finish`, {
      token,
      body: { endOdometerKm: startKm + 19 },
    });
    assert.equal(finished.status, 200);
    assert.equal(finished.json.status, 'done');
    assert.equal(finished.json.endOdometerKm, startKm + 19);

    assert.equal((await request('GET', '/services/current', { token })).json, null);
    assert.equal(
      (
        await request('POST', `/services/${service.id}/finish`, {
          token,
          body: { endOdometerKm: startKm + 20 },
        })
      ).status,
      409
    );

    const history = await request('GET', '/me/history?days=1', { token });
    assert.equal(history.json[0].date, '2026-11-02');
    assert.equal(history.json[0].servicesCount, 1);

    // The next service can now start.
    assert.equal((await request('POST', `/services/${second.id}/start`, { token })).status, 200);
  });

  it('only starts services of the current day', async () => {
    const { request, token } = await firstServiceOfDay();
    const tomorrow = (await request('GET', '/services?from=2026-11-03', { token })).json[0];
    const check = await request('POST', `/services/${tomorrow.id}/vehicle-check`, {
      token,
      body: { ...FULL_CHECK, odometerKm: 10_000_00 },
    });
    assert.equal(check.status, 200);
    const res = await request('POST', `/services/${tomorrow.id}/start`, { token });
    assert.equal(res.status, 409);
    assert.equal(res.json.error.code, 'not_today');
  });

  it('refuses trip actions on a service that is not in progress', async () => {
    const { request, token, service } = await firstServiceOfDay();
    assert.equal(
      (await request('POST', `/services/${service.id}/stops/2/serve`, { token })).status,
      409
    );
    assert.equal((await request('GET', `/services/${service.id}/report`, { token })).status, 409);
    assert.equal(
      (
        await request('POST', `/services/${service.id}/position`, {
          token,
          body: { latitude: 1, longitude: 1 },
        })
      ).status,
      409
    );
  });
});
