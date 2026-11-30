import { randomUUID } from 'node:crypto';

import type { Db } from '../db.ts';
import { transaction } from '../db.ts';
import { HttpError } from '../errors.ts';

export const INCIDENT_TYPES = [
  'delay',
  'breakdown',
  'accident',
  'passenger',
  'road_blocked',
  'other',
] as const;
export type IncidentType = (typeof INCIDENT_TYPES)[number];

type IncidentRow = {
  id: string;
  service_id: string | null;
  type: IncidentType;
  line: string;
  description: string | null;
  status: 'open' | 'resolved';
  depot_reply: string | null;
  location_label: string | null;
  latitude: number | null;
  longitude: number | null;
  created_at: string;
};

export type IncidentDto = {
  id: string;
  type: IncidentType;
  createdAt: string;
  line: string;
  serviceId?: string;
  description?: string;
  status: 'open' | 'resolved';
  depotReply?: string;
  location?: { label: string; coords?: { latitude: number; longitude: number } };
};

export type NewIncidentInput = {
  type: IncidentType;
  description?: string;
  serviceId?: string;
  location?: { label: string; coords?: { latitude: number; longitude: number } };
};

function toDto(row: IncidentRow): IncidentDto {
  return {
    id: row.id,
    type: row.type,
    createdAt: row.created_at,
    line: row.line,
    status: row.status,
    ...(row.service_id && { serviceId: row.service_id }),
    ...(row.description && { description: row.description }),
    ...(row.depot_reply && { depotReply: row.depot_reply }),
    ...(row.location_label && {
      location: {
        label: row.location_label,
        ...(row.latitude !== null &&
          row.longitude !== null && {
            coords: { latitude: row.latitude, longitude: row.longitude },
          }),
      },
    }),
  };
}

export function listIncidents(db: Db, driverId: string): IncidentDto[] {
  const rows = db
    .prepare('SELECT * FROM incidents WHERE driver_id = ? ORDER BY created_at DESC')
    .all(driverId) as IncidentRow[];
  return rows.map(toDto);
}

/**
 * The incident is attached to the given service, or to the service in progress.
 * Its line is the service's line (or the driver's most recent one).
 */
function resolveService(db: Db, driverId: string, serviceId?: string) {
  const sql = `SELECT s.id, r.line FROM services s JOIN routes r ON r.id = s.route_id WHERE s.driver_id = ?`;
  if (serviceId) {
    const row = db.prepare(`${sql} AND s.id = ?`).get(driverId, serviceId) as
      { id: string; line: string } | undefined;
    if (!row) throw new HttpError(404, 'not_found', 'Service introuvable.');
    return row;
  }
  const current = db.prepare(`${sql} AND s.status = 'in_progress'`).get(driverId) as
    { id: string; line: string } | undefined;
  if (current) return current;
  const recent = db
    .prepare(`${sql} AND s.status <> 'planned' ORDER BY s.departure_at DESC LIMIT 1`)
    .get(driverId) as { line: string } | undefined;
  return { id: null, line: recent?.line ?? '' };
}

/** Creates the incident and posts it in the depot conversation ("Signalement envoyé"). */
export function reportIncident(
  db: Db,
  driverId: string,
  input: NewIncidentInput,
  now: Date
): IncidentDto {
  const service = resolveService(db, driverId, input.serviceId);
  const id = randomUUID();
  const createdAt = now.toISOString();

  transaction(db, () => {
    db.prepare(
      `INSERT INTO incidents (id, driver_id, service_id, type, line, description, location_label, latitude, longitude, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      id,
      driverId,
      service.id,
      input.type,
      service.line,
      input.description?.trim() || null,
      input.location?.label ?? null,
      input.location?.coords?.latitude ?? null,
      input.location?.coords?.longitude ?? null,
      createdAt
    );
    db.prepare(
      `INSERT INTO messages (id, driver_id, author, incident_id, sent_at) VALUES (?, ?, 'driver', ?, ?)`
    ).run(randomUUID(), driverId, id, createdAt);
  });

  const row = db.prepare('SELECT * FROM incidents WHERE id = ?').get(id) as IncidentRow;
  return toDto(row);
}
