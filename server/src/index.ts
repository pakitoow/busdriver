import { serve } from '@hono/node-server';

import { createApp } from './app.ts';
import { openDb } from './db.ts';
import { DEMO_DRIVERS, DEMO_PASSWORD, seedAll } from './seed.ts';

const PORT = Number(process.env.PORT ?? 3000);
const DB_PATH = process.env.DB_PATH ?? new URL('../data/busdriver.db', import.meta.url).pathname;

const db = openDb(DB_PATH);
seedAll(db);

const app = createApp({ db, logRequests: true });

// 0.0.0.0 so phones on the same Wi-Fi (Expo Go) can reach the API.
serve({ fetch: app.fetch, port: PORT, hostname: '0.0.0.0' }, ({ port }) => {
  console.log(`API BusDriver → http://localhost:${port}/api`);
  console.log(
    `Comptes de démo : ${DEMO_DRIVERS.map((d) => d.matricule).join(', ')} / mot de passe « ${DEMO_PASSWORD} »`
  );
});

const shutdown = () => {
  db.close();
  process.exit(0);
};
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
