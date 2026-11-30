/** npm run db:reset — deletes the local database; it is recreated with demo data at next start. */
import { rmSync } from 'node:fs';

const DB_PATH = process.env.DB_PATH ?? new URL('../../data/busdriver.db', import.meta.url).pathname;

for (const suffix of ['', '-wal', '-shm']) rmSync(`${DB_PATH}${suffix}`, { force: true });
console.log(`Base supprimée : ${DB_PATH}`);
