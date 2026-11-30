import { createApp } from '../src/app.ts';
import { openDb } from '../src/db.ts';
import { DEMO_PASSWORD, seedAll } from '../src/seed.ts';
import { toDayKey } from '../src/time.ts';

/** Monday 2 November 2026, 07:20 local time — the day shown in the mockups. */
export const MONDAY_0720 = new Date(2026, 10, 2, 7, 20);

/** Fresh in-memory API with demo data and a controllable clock. */
export function setup(start = MONDAY_0720) {
  let now = new Date(start);
  const db = openDb(':memory:');
  seedAll(db, now);
  const app = createApp({ db, clock: () => new Date(now) });

  const request = async (
    method: string,
    path: string,
    { token, body }: { token?: string; body?: unknown } = {}
  ) => {
    const res = await app.request(`/api${path}`, {
      method,
      headers: {
        ...(body !== undefined && { 'content-type': 'application/json' }),
        ...(token && { authorization: `Bearer ${token}` }),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    const text = await res.text();
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const json: any = text ? JSON.parse(text) : undefined;
    return { status: res.status, json };
  };

  const login = async (matricule = 'CH-1042', password = DEMO_PASSWORD) => {
    const res = await request('POST', '/auth/login', { body: { matricule, password } });
    if (res.status !== 200) throw new Error(`login failed: ${JSON.stringify(res.json)}`);
    return res.json.token as string;
  };

  return {
    app,
    db,
    request,
    login,
    today: () => toDayKey(now),
    setNow: (d: Date) => {
      now = new Date(d);
    },
    advance: (minutes: number) => {
      now = new Date(now.getTime() + minutes * 60_000);
    },
  };
}
