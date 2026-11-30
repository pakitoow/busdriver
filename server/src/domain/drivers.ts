import type { Db } from '../db.ts';
import { notFound } from '../errors.ts';

type DriverRow = {
  id: string;
  matricule: string;
  first_name: string;
  last_name: string;
  password_hash: string;
  notifications_enabled: number;
  depot_id: string;
  depot_name: string;
  depot_phone: string;
};

export type DriverDto = {
  id: string;
  matricule: string;
  firstName: string;
  lastName: string;
  depot: { id: string; name: string; phone: string };
  notificationsEnabled: boolean;
};

const DRIVER_SELECT = `
  SELECT d.*, p.name AS depot_name, p.phone AS depot_phone
  FROM drivers d JOIN depots p ON p.id = d.depot_id`;

function toDto(row: DriverRow): DriverDto {
  return {
    id: row.id,
    matricule: row.matricule,
    firstName: row.first_name,
    lastName: row.last_name,
    depot: { id: row.depot_id, name: row.depot_name, phone: row.depot_phone },
    notificationsEnabled: row.notifications_enabled === 1,
  };
}

/** For login only: also returns the password hash. */
export function findByMatricule(db: Db, matricule: string) {
  const row = db
    .prepare(`${DRIVER_SELECT} WHERE d.matricule = ? COLLATE NOCASE`)
    .get(matricule.trim()) as DriverRow | undefined;
  return row ? { driver: toDto(row), passwordHash: row.password_hash } : null;
}

export function getDriver(db: Db, driverId: string): DriverDto {
  const row = db.prepare(`${DRIVER_SELECT} WHERE d.id = ?`).get(driverId) as DriverRow | undefined;
  if (!row) throw notFound('Chauffeur');
  return toDto(row);
}

export function updateSettings(
  db: Db,
  driverId: string,
  settings: { notificationsEnabled: boolean }
): DriverDto {
  db.prepare('UPDATE drivers SET notifications_enabled = ? WHERE id = ?').run(
    settings.notificationsEnabled ? 1 : 0,
    driverId
  );
  return getDriver(db, driverId);
}
