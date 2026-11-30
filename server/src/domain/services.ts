/**
 * Bus services ("services" in the mockups): planning, vehicle check, trip progress and report.
 * All functions check that the service belongs to the driver.
 */
import type { Db } from '../db.ts';
import { transaction } from '../db.ts';
import { HttpError, notFound } from '../errors.ts';
import { pathLengthKm } from '../geo.ts';
import { addMinutes, minutesBetween, startOfDay, toDayKey } from '../time.ts';

export const VEHICLE_CHECK_ITEMS = [
  'tires',
  'brakes',
  'lights',
  'mirrors',
  'doors_ramp',
  'cleanliness',
] as const;
export type VehicleCheckItem = (typeof VEHICLE_CHECK_ITEMS)[number];

export const FUEL_LEVELS = ['quarter', 'half', 'three_quarters', 'full'] as const;
export type FuelLevel = (typeof FUEL_LEVELS)[number];

export type ServiceStatus = 'planned' | 'in_progress' | 'done';

type ServiceRow = {
  id: string;
  driver_id: string;
  route_id: string;
  bus_number: string;
  departure_at: string;
  arrival_at: string;
  status: ServiceStatus;
  checked_at: string | null;
  start_odometer_km: number | null;
  end_odometer_km: number | null;
  started_at: string | null;
  ended_at: string | null;
  last_latitude: number | null;
  last_longitude: number | null;
  last_position_at: string | null;
  line: string;
  origin: string;
  destination: string;
  stops_count: number;
};

export type ServiceDto = {
  id: string;
  line: string;
  from: string;
  to: string;
  departureAt: string;
  arrivalAt: string;
  busNumber: string;
  stopsCount: number;
  status: ServiceStatus;
  vehicleChecked: boolean;
  startedAt?: string;
  endedAt?: string;
  startOdometerKm?: number;
};

export type StopDto = {
  id: string;
  position: number;
  name: string;
  scheduledAt: string;
  status: 'served' | 'next' | 'upcoming' | 'skipped';
  servedAt?: string;
  isTerminus: boolean;
  coords: { latitude: number; longitude: number };
};

export type ServiceReportDto = {
  serviceId: string;
  line: string;
  from: string;
  to: string;
  scheduledDepartureAt: string;
  scheduledArrivalAt: string;
  startedAt: string;
  endedAt: string;
  /** Arrival delay vs schedule, in minutes (negative = early). */
  arrivalDelayMinutes: number;
  durationMinutes: number;
  stopsServed: number;
  stopsTotal: number;
  distanceKm: number;
  incidentsCount: number;
  startOdometerKm: number;
  endOdometerKm?: number;
  status: ServiceStatus;
};

export type WorkDaySummaryDto = {
  date: string;
  line: string;
  servicesCount: number;
  drivingMinutes: number;
  status: 'done';
};

const SERVICE_SELECT = `
  SELECT s.*, r.line, r.origin, r.destination,
         (SELECT COUNT(*) FROM route_stops rs WHERE rs.route_id = s.route_id) AS stops_count
  FROM services s JOIN routes r ON r.id = s.route_id`;

function toDto(row: ServiceRow): ServiceDto {
  return {
    id: row.id,
    line: row.line,
    from: row.origin,
    to: row.destination,
    departureAt: row.departure_at,
    arrivalAt: row.arrival_at,
    busNumber: row.bus_number,
    stopsCount: row.stops_count,
    status: row.status,
    vehicleChecked: row.checked_at !== null,
    ...(row.started_at && { startedAt: row.started_at }),
    ...(row.ended_at && { endedAt: row.ended_at }),
    ...(row.start_odometer_km !== null && { startOdometerKm: row.start_odometer_km }),
  };
}

function findRow(db: Db, driverId: string, serviceId: string): ServiceRow {
  const row = db
    .prepare(`${SERVICE_SELECT} WHERE s.id = ? AND s.driver_id = ?`)
    .get(serviceId, driverId) as ServiceRow | undefined;
  if (!row) throw notFound('Service');
  return row;
}

// Planning ---------------------------------------------------------------------

/** Services departing in [from, to), sorted by departure. */
export function listServices(db: Db, driverId: string, from: Date, to: Date): ServiceDto[] {
  const rows = db
    .prepare(
      `${SERVICE_SELECT} WHERE s.driver_id = ? AND s.departure_at >= ? AND s.departure_at < ?
       ORDER BY s.departure_at`
    )
    .all(driverId, from.toISOString(), to.toISOString()) as ServiceRow[];
  return rows.map(toDto);
}

export function getService(db: Db, driverId: string, serviceId: string): ServiceDto {
  return toDto(findRow(db, driverId, serviceId));
}

export function getCurrentService(db: Db, driverId: string): ServiceDto | null {
  const row = db
    .prepare(`${SERVICE_SELECT} WHERE s.driver_id = ? AND s.status = 'in_progress'`)
    .get(driverId) as ServiceRow | undefined;
  return row ? toDto(row) : null;
}

/** Done services grouped by day, most recent first. */
export function getHistory(db: Db, driverId: string, days: number): WorkDaySummaryDto[] {
  const rows = db
    .prepare(
      `${SERVICE_SELECT} WHERE s.driver_id = ? AND s.status = 'done' ORDER BY s.departure_at DESC`
    )
    .all(driverId) as ServiceRow[];

  const byDay = new Map<string, ServiceRow[]>();
  for (const row of rows) {
    const key = toDayKey(new Date(row.departure_at));
    if (!byDay.has(key) && byDay.size >= days) break;
    byDay.set(key, [...(byDay.get(key) ?? []), row]);
  }

  return [...byDay.entries()].map(([date, services]) => ({
    date,
    // Services are sorted newest first: the day's first service is the last one.
    line: services[services.length - 1].line,
    servicesCount: services.length,
    drivingMinutes: services.reduce(
      (sum, s) => sum + minutesBetween(s.started_at ?? s.departure_at, s.ended_at ?? s.arrival_at),
      0
    ),
    status: 'done',
  }));
}

// Stops ------------------------------------------------------------------------

type RouteStopRow = {
  position: number;
  name: string;
  latitude: number;
  longitude: number;
  offset_min: number;
  served_at: string | null;
};

function stopRows(db: Db, row: ServiceRow): RouteStopRow[] {
  return db
    .prepare(
      `SELECT rs.position, rs.name, rs.latitude, rs.longitude, rs.offset_min, ss.served_at
       FROM route_stops rs
       LEFT JOIN served_stops ss ON ss.service_id = ? AND ss.position = rs.position
       WHERE rs.route_id = ? ORDER BY rs.position`
    )
    .all(row.id, row.route_id) as RouteStopRow[];
}

function toStops(row: ServiceRow, rows: RouteStopRow[]): StopDto[] {
  const nextPosition =
    row.status === 'in_progress' ? rows.find((s) => !s.served_at)?.position : undefined;
  return rows.map((s) => ({
    id: String(s.position),
    position: s.position,
    name: s.name,
    scheduledAt: addMinutes(new Date(row.departure_at), s.offset_min).toISOString(),
    status: s.served_at
      ? 'served'
      : s.position === nextPosition
        ? 'next'
        : row.status === 'done'
          ? 'skipped'
          : 'upcoming',
    ...(s.served_at && { servedAt: s.served_at }),
    isTerminus: s.position === 1 || s.position === rows.length,
    coords: { latitude: s.latitude, longitude: s.longitude },
  }));
}

export function getStops(db: Db, driverId: string, serviceId: string): StopDto[] {
  const row = findRow(db, driverId, serviceId);
  return toStops(row, stopRows(db, row));
}

// Trip lifecycle -----------------------------------------------------------------

/** Last odometer reading known for this bus (end of its previous service). */
function lastKnownOdometer(db: Db, busNumber: string, exceptServiceId: string): number | null {
  const row = db
    .prepare(
      `SELECT MAX(COALESCE(end_odometer_km, start_odometer_km)) AS km
       FROM services WHERE bus_number = ? AND id <> ?`
    )
    .get(busNumber, exceptServiceId) as { km: number | null };
  return row.km;
}

export type VehicleCheckInput = {
  checkedItems: VehicleCheckItem[];
  odometerKm: number;
  fuelLevel: FuelLevel;
};

export function submitVehicleCheck(
  db: Db,
  driverId: string,
  serviceId: string,
  input: VehicleCheckInput,
  now: Date
): ServiceDto {
  const row = findRow(db, driverId, serviceId);
  if (row.status !== 'planned') {
    throw new HttpError(409, 'invalid_state', 'Ce service a déjà commencé.');
  }
  const missing = VEHICLE_CHECK_ITEMS.filter((item) => !input.checkedItems.includes(item));
  if (missing.length > 0) {
    throw new HttpError(
      422,
      'check_incomplete',
      `Encore ${missing.length} point${missing.length > 1 ? 's' : ''} à vérifier.`
    );
  }
  const last = lastKnownOdometer(db, row.bus_number, row.id);
  if (last !== null && input.odometerKm < last) {
    throw new HttpError(
      422,
      'odometer_too_low',
      `Kilométrage inférieur au dernier relevé du bus (${last.toLocaleString('fr-FR')} km).`
    );
  }

  db.prepare(
    `UPDATE services SET checked_at = ?, checked_items = ?, fuel_level = ?, start_odometer_km = ?
     WHERE id = ?`
  ).run(
    now.toISOString(),
    JSON.stringify(input.checkedItems),
    input.fuelLevel,
    input.odometerKm,
    row.id
  );
  return getService(db, driverId, serviceId);
}

export function startService(db: Db, driverId: string, serviceId: string, now: Date): ServiceDto {
  const row = findRow(db, driverId, serviceId);
  if (row.status === 'in_progress') return toDto(row); // idempotent
  if (row.status === 'done') {
    throw new HttpError(409, 'invalid_state', 'Ce service est déjà terminé.');
  }
  if (!row.checked_at) {
    throw new HttpError(
      409,
      'check_required',
      'Faites la vérification du véhicule avant le départ.'
    );
  }
  if (startOfDay(new Date(row.departure_at)).getTime() !== startOfDay(now).getTime()) {
    throw new HttpError(409, 'not_today', 'Seuls les services du jour peuvent être démarrés.');
  }
  if (getCurrentService(db, driverId)) {
    throw new HttpError(409, 'already_in_progress', 'Un autre service est déjà en cours.');
  }

  transaction(db, () => {
    db.prepare(`UPDATE services SET status = 'in_progress', started_at = ? WHERE id = ?`).run(
      now.toISOString(),
      row.id
    );
    // Leaving the first terminus = first stop served.
    db.prepare('INSERT INTO served_stops (service_id, position, served_at) VALUES (?, 1, ?)').run(
      row.id,
      now.toISOString()
    );
  });
  return getService(db, driverId, serviceId);
}

function requireInProgress(row: ServiceRow): void {
  if (row.status !== 'in_progress') {
    throw new HttpError(409, 'invalid_state', 'Ce service n’est pas en cours.');
  }
}

/**
 * Marks a stop as served. The client sends the position it believes is next,
 * so a double tap can't skip a stop.
 */
export function serveStop(
  db: Db,
  driverId: string,
  serviceId: string,
  position: number,
  now: Date
): StopDto[] {
  const row = findRow(db, driverId, serviceId);
  requireInProgress(row);
  const stops = toStops(row, stopRows(db, row));
  const next = stops.find((s) => s.status === 'next');
  if (!next) throw new HttpError(409, 'no_next_stop', 'Tous les arrêts sont déjà desservis.');
  if (next.position !== position) {
    throw new HttpError(409, 'stop_mismatch', `Le prochain arrêt est « ${next.name} ».`);
  }
  db.prepare('INSERT INTO served_stops (service_id, position, served_at) VALUES (?, ?, ?)').run(
    row.id,
    position,
    now.toISOString()
  );
  return getStops(db, driverId, serviceId);
}

export function recordPosition(
  db: Db,
  driverId: string,
  serviceId: string,
  coords: { latitude: number; longitude: number },
  now: Date
): void {
  const row = findRow(db, driverId, serviceId);
  requireInProgress(row);
  db.prepare(
    'UPDATE services SET last_latitude = ?, last_longitude = ?, last_position_at = ? WHERE id = ?'
  ).run(coords.latitude, coords.longitude, now.toISOString(), row.id);
}

function buildReport(db: Db, row: ServiceRow, now: Date): ServiceReportDto {
  if (row.status === 'planned' || !row.started_at || row.start_odometer_km === null) {
    throw new HttpError(409, 'invalid_state', 'Ce service n’a pas encore commencé.');
  }
  const stops = stopRows(db, row);
  const served = stops.filter((s) => s.served_at);
  const endedAt = row.ended_at ?? now.toISOString();
  const incidents = db
    .prepare('SELECT COUNT(*) AS n FROM incidents WHERE service_id = ?')
    .get(row.id) as { n: number };

  return {
    serviceId: row.id,
    line: row.line,
    from: row.origin,
    to: row.destination,
    scheduledDepartureAt: row.departure_at,
    scheduledArrivalAt: row.arrival_at,
    startedAt: row.started_at,
    endedAt,
    arrivalDelayMinutes: minutesBetween(row.arrival_at, endedAt),
    durationMinutes: minutesBetween(row.started_at, endedAt),
    stopsServed: served.length,
    stopsTotal: stops.length,
    distanceKm: Math.round(pathLengthKm(served) * 10) / 10,
    incidentsCount: incidents.n,
    startOdometerKm: row.start_odometer_km,
    ...(row.end_odometer_km !== null && { endOdometerKm: row.end_odometer_km }),
    status: row.status,
  };
}

/** Report of an in-progress (preview, ends "now") or finished service. */
export function getReport(db: Db, driverId: string, serviceId: string, now: Date) {
  return buildReport(db, findRow(db, driverId, serviceId), now);
}

export function finishService(
  db: Db,
  driverId: string,
  serviceId: string,
  endOdometerKm: number,
  now: Date
): ServiceReportDto {
  const row = findRow(db, driverId, serviceId);
  requireInProgress(row);
  const start = row.start_odometer_km ?? 0;
  if (endOdometerKm < start) {
    throw new HttpError(
      422,
      'odometer_too_low',
      `Le kilométrage de fin doit être supérieur à celui du départ (${start.toLocaleString('fr-FR')} km).`
    );
  }
  db.prepare(
    `UPDATE services SET status = 'done', ended_at = ?, end_odometer_km = ? WHERE id = ?`
  ).run(now.toISOString(), endOdometerKm, row.id);
  return getReport(db, driverId, serviceId, now);
}
