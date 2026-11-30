import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

export type Db = DatabaseSync;

const SCHEMA = `
CREATE TABLE IF NOT EXISTS depots (
  id    TEXT PRIMARY KEY,
  name  TEXT NOT NULL,
  phone TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS drivers (
  id                    TEXT PRIMARY KEY,
  matricule             TEXT NOT NULL UNIQUE,
  first_name            TEXT NOT NULL,
  last_name             TEXT NOT NULL,
  password_hash         TEXT NOT NULL,
  depot_id              TEXT NOT NULL REFERENCES depots(id),
  notifications_enabled INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY,
  driver_id  TEXT NOT NULL REFERENCES drivers(id) ON DELETE CASCADE,
  expires_at TEXT NOT NULL
);

-- A route = one line in one direction, with its ordered stops.
CREATE TABLE IF NOT EXISTS routes (
  id           TEXT PRIMARY KEY,
  line         TEXT NOT NULL,
  origin       TEXT NOT NULL,
  destination  TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS route_stops (
  route_id    TEXT NOT NULL REFERENCES routes(id),
  position    INTEGER NOT NULL,
  name        TEXT NOT NULL,
  latitude    REAL NOT NULL,
  longitude   REAL NOT NULL,
  -- minutes after the scheduled departure
  offset_min  INTEGER NOT NULL,
  PRIMARY KEY (route_id, position)
);

CREATE TABLE IF NOT EXISTS services (
  id                 TEXT PRIMARY KEY,
  driver_id          TEXT NOT NULL REFERENCES drivers(id),
  route_id           TEXT NOT NULL REFERENCES routes(id),
  bus_number         TEXT NOT NULL,
  departure_at       TEXT NOT NULL,
  arrival_at         TEXT NOT NULL,
  status             TEXT NOT NULL DEFAULT 'planned'
                     CHECK (status IN ('planned', 'in_progress', 'done')),
  checked_at         TEXT,
  checked_items      TEXT,
  fuel_level         TEXT,
  start_odometer_km  INTEGER,
  end_odometer_km    INTEGER,
  started_at         TEXT,
  ended_at           TEXT,
  last_latitude      REAL,
  last_longitude     REAL,
  last_position_at   TEXT
);
CREATE INDEX IF NOT EXISTS services_driver_departure ON services(driver_id, departure_at);
-- At most one service in progress per driver.
CREATE UNIQUE INDEX IF NOT EXISTS services_one_in_progress
  ON services(driver_id) WHERE status = 'in_progress';

CREATE TABLE IF NOT EXISTS served_stops (
  service_id TEXT NOT NULL REFERENCES services(id) ON DELETE CASCADE,
  position   INTEGER NOT NULL,
  served_at  TEXT NOT NULL,
  PRIMARY KEY (service_id, position)
);

CREATE TABLE IF NOT EXISTS incidents (
  id             TEXT PRIMARY KEY,
  driver_id      TEXT NOT NULL REFERENCES drivers(id),
  service_id     TEXT REFERENCES services(id),
  type           TEXT NOT NULL,
  line           TEXT NOT NULL,
  description    TEXT,
  status         TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'resolved')),
  depot_reply    TEXT,
  location_label TEXT,
  latitude       REAL,
  longitude      REAL,
  created_at     TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS incidents_driver ON incidents(driver_id, created_at);

CREATE TABLE IF NOT EXISTS messages (
  id          TEXT PRIMARY KEY,
  driver_id   TEXT NOT NULL REFERENCES drivers(id),
  author      TEXT NOT NULL CHECK (author IN ('driver', 'depot')),
  text        TEXT,
  incident_id TEXT REFERENCES incidents(id),
  sent_at     TEXT NOT NULL,
  read_at     TEXT
);
CREATE INDEX IF NOT EXISTS messages_driver ON messages(driver_id, sent_at);
`;

/** Opens (and creates if needed) the database. Use ":memory:" in tests. */
export function openDb(path: string): Db {
  if (path !== ':memory:') mkdirSync(dirname(path), { recursive: true });
  const db = new DatabaseSync(path);
  db.exec('PRAGMA foreign_keys = ON;');
  if (path !== ':memory:') db.exec('PRAGMA journal_mode = WAL;');
  db.exec(SCHEMA);
  return db;
}

/** Runs fn inside a transaction (rolled back if it throws). */
export function transaction<T>(db: Db, fn: () => T): T {
  db.exec('BEGIN');
  try {
    const result = fn();
    db.exec('COMMIT');
    return result;
  } catch (e) {
    db.exec('ROLLBACK');
    throw e;
  }
}
