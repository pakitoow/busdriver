/**
 * Demo data. Routes and names come from the mockups (docs/design/busdriver-maquettes.pdf).
 *
 * - seedReferenceData(): depots, drivers, routes — only when the database is empty.
 * - ensureSchedule(): generates the planning from 14 days ago to 14 days ahead for every
 *   driver. Idempotent: days that already have services are left untouched, so it runs at
 *   every server start and the planning always contains "today".
 */
import { randomUUID } from 'node:crypto';

import { hashPassword } from './auth.ts';
import { transaction, type Db } from './db.ts';
import { pathLengthKm, type Coordinates } from './geo.ts';
import { addDays, addMinutes, at, startOfDay } from './time.ts';

export const DEMO_PASSWORD = 'busdriver';
export const DEMO_DRIVERS = [
  { id: 'drv-1042', matricule: 'CH-1042', firstName: 'Youssef', lastName: 'Benali' },
  { id: 'drv-2077', matricule: 'CH-2077', firstName: 'Karim', lastName: 'Alaoui' },
];

type RouteSeed = {
  id: string;
  line: string;
  origin: string;
  destination: string;
  stops: { name: string; offset: number; coords: Coordinates }[];
};

/** Builds coordinates by walking [km north, km east] steps from a start point. */
function walk(start: Coordinates, steps: [number, number][]): Coordinates[] {
  const points = [start];
  for (const [north, east] of steps) {
    const prev = points[points.length - 1];
    points.push({
      latitude: prev.latitude + north / 110.574,
      longitude: prev.longitude + east / (111.32 * Math.cos((prev.latitude * Math.PI) / 180)),
    });
  }
  return points;
}

function makeRoutes(
  line: string,
  names: string[],
  offsets: number[],
  coords: Coordinates[]
): RouteSeed[] {
  const forward: RouteSeed = {
    id: `L${line}-A`,
    line,
    origin: names[0].replace(/^Terminus /, ''),
    destination: names[names.length - 1],
    stops: names.map((name, i) => ({ name, offset: offsets[i], coords: coords[i] })),
  };
  const total = offsets[offsets.length - 1];
  const reversedNames = [...names].reverse();
  const backward: RouteSeed = {
    id: `L${line}-R`,
    line,
    origin: forward.destination,
    destination: forward.origin,
    stops: reversedNames.map((name, i) => ({
      name:
        i === reversedNames.length - 1
          ? `Terminus ${forward.origin}`
          : name.replace(/^Terminus /, ''),
      offset: total - offsets[offsets.length - 1 - i],
      coords: coords[coords.length - 1 - i],
    })),
  };
  return [forward, backward];
}

const LINE_7 = makeRoutes(
  '7',
  [
    'Terminus Centre-ville',
    'Hôtel de ville',
    'Rue des Orangers',
    'Hôpital régional',
    'Place du Marché',
    'Parc municipal',
    'Lycée technique',
    'Quartier des Jardins',
    'Stade municipal',
    'Rond-point de la Gare',
    'Cité administrative',
    'Résidence universitaire',
    'Faculté des sciences',
    'Campus universitaire',
  ],
  [0, 3, 7, 11, 15, 19, 23, 27, 31, 35, 39, 44, 49, 55],
  walk({ latitude: 33.5951, longitude: -7.6188 }, [
    [-0.4, 1.3],
    [-0.6, 1.2],
    [-0.3, 1.4],
    [-0.9, 1.0],
    [-1.0, 0.9],
    [-0.5, 1.3],
    [0.2, 1.4],
    [-0.4, 1.3],
    [-1.1, 0.8],
    [-0.8, 1.1],
    [-0.3, 1.4],
    [-0.6, 1.2],
    [-0.9, 1.1],
  ])
);

const LINE_3 = makeRoutes(
  '3',
  [
    'Gare routière',
    'Place de la Liberté',
    'Rue du Commerce',
    'Clinique du Parc',
    'Quartier Industriel Nord',
    'Usine textile',
    'Centre logistique',
    'Parc d’activités',
    'Zone industrielle',
  ],
  [0, 5, 10, 15, 20, 25, 30, 35, 40],
  walk({ latitude: 33.5869, longitude: -7.5905 }, [
    [0.9, 0.6],
    [1.0, 0.4],
    [0.8, 0.9],
    [1.2, 0.5],
    [0.7, 1.0],
    [1.1, 0.3],
    [0.6, 1.1],
    [0.9, 0.7],
  ])
);

export const ROUTES: RouteSeed[] = [...LINE_7, ...LINE_3];

/** Weekly template, by day of week (0 = Sunday). [hh, mm, routeId, bus] */
const WEEK_TEMPLATE: Record<number, [number, number, string, string][]> = {
  0: [],
  1: [
    [7, 30, 'L7-A', '214'],
    [10, 0, 'L7-R', '214'],
    [14, 30, 'L3-A', '108'],
  ],
  2: [
    [6, 45, 'L3-A', '108'],
    [8, 0, 'L3-R', '108'],
    [11, 0, 'L7-A', '214'],
    [13, 30, 'L7-R', '214'],
  ],
  3: [
    [7, 30, 'L7-A', '214'],
    [10, 0, 'L7-R', '214'],
    [14, 30, 'L3-A', '108'],
  ],
  4: [
    [6, 45, 'L3-A', '108'],
    [8, 0, 'L3-R', '108'],
    [11, 0, 'L7-A', '214'],
    [13, 30, 'L7-R', '214'],
  ],
  5: [
    [7, 30, 'L7-A', '214'],
    [10, 0, 'L7-R', '214'],
    [14, 30, 'L3-A', '108'],
  ],
  6: [
    [8, 0, 'L7-A', '214'],
    [10, 0, 'L7-R', '214'],
  ],
};

const BUS_ODOMETER_START: Record<string, number> = { '214': 184_120, '108': 96_480 };

/** Small deterministic PRNG so the demo data is the same on every machine. */
function prng(seed: number) {
  let t = seed >>> 0;
  return () => {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), t | 1);
    r ^= r + Math.imul(r ^ (r >>> 7), r | 61);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

export function seedReferenceData(db: Db): void {
  const hasData = db.prepare('SELECT COUNT(*) AS n FROM drivers').get() as { n: number };
  if (hasData.n > 0) return;

  transaction(db, () => {
    db.prepare('INSERT INTO depots (id, name, phone) VALUES (?, ?, ?)').run(
      'depot-centre',
      'Dépôt Centre',
      '+212522000000'
    );
    const passwordHash = hashPassword(DEMO_PASSWORD);
    for (const d of DEMO_DRIVERS) {
      db.prepare(
        `INSERT INTO drivers (id, matricule, first_name, last_name, password_hash, depot_id)
         VALUES (?, ?, ?, ?, ?, 'depot-centre')`
      ).run(d.id, d.matricule, d.firstName, d.lastName, passwordHash);
    }
    for (const r of ROUTES) {
      db.prepare('INSERT INTO routes (id, line, origin, destination) VALUES (?, ?, ?, ?)').run(
        r.id,
        r.line,
        r.origin,
        r.destination
      );
      r.stops.forEach((s, i) =>
        db
          .prepare(
            `INSERT INTO route_stops (route_id, position, name, latitude, longitude, offset_min)
             VALUES (?, ?, ?, ?, ?, ?)`
          )
          .run(r.id, i + 1, s.name, s.coords.latitude, s.coords.longitude, s.offset)
      );
    }
  });
}

function lastOdometer(db: Db, bus: string): number {
  const row = db
    .prepare('SELECT MAX(end_odometer_km) AS km FROM services WHERE bus_number = ?')
    .get(bus) as { km: number | null };
  return row.km ?? BUS_ODOMETER_START[bus] ?? 100_000;
}

/** Creates the services of the -14…+14 day window that don't exist yet. */
export function ensureSchedule(db: Db, now = new Date()): void {
  const today = startOfDay(now);
  const drivers = db.prepare('SELECT id FROM drivers ORDER BY id').all() as { id: string }[];
  const routeById = new Map(ROUTES.map((r) => [r.id, r]));
  const countOnDay = db.prepare(
    'SELECT COUNT(*) AS n FROM services WHERE driver_id = ? AND departure_at >= ? AND departure_at < ?'
  );
  const insertService = db.prepare(
    `INSERT INTO services (id, driver_id, route_id, bus_number, departure_at, arrival_at, status,
       checked_at, checked_items, fuel_level, start_odometer_km, end_odometer_km, started_at, ended_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );
  const insertServed = db.prepare(
    'INSERT INTO served_stops (service_id, position, served_at) VALUES (?, ?, ?)'
  );

  transaction(db, () => {
    drivers.forEach((driver, driverIndex) => {
      for (let offset = -14; offset <= 14; offset++) {
        const day = addDays(today, offset);
        const existing = countOnDay.get(
          driver.id,
          day.toISOString(),
          addDays(day, 1).toISOString()
        ) as { n: number };
        if (existing.n > 0) continue;

        const random = prng(day.getTime() / 86_400_000 + driverIndex * 1000);
        const isPast = day < today;
        // The second demo driver works on the other line so both plannings differ.
        const template = WEEK_TEMPLATE[day.getDay()].map(
          ([h, m, routeId, bus]) =>
            (driverIndex % 2 === 0
              ? [h, m, routeId, bus]
              : [
                  h,
                  m,
                  routeId.startsWith('L7')
                    ? routeId.replace('L7', 'L3')
                    : routeId.replace('L3', 'L7'),
                  bus === '214' ? '305' : '412',
                ]) as [number, number, string, string]
        );

        for (const [h, m, routeId, bus] of template) {
          const route = routeById.get(routeId)!;
          const departure = at(day, h, m);
          const duration = route.stops[route.stops.length - 1].offset;
          const arrival = addMinutes(departure, duration);
          const id = randomUUID();

          if (!isPast) {
            insertService.run(
              id,
              driver.id,
              routeId,
              bus,
              departure.toISOString(),
              arrival.toISOString(),
              'planned',
              null,
              null,
              null,
              null,
              null,
              null,
              null
            );
            continue;
          }

          // Past day: the service was driven. Simulate realistic timings and readings.
          const startDelay = Math.floor(random() * 3);
          const startOdo = lastOdometer(db, bus) + Math.floor(random() * 4);
          const distance = pathLengthKm(route.stops.map((s) => s.coords));
          const endOdo = startOdo + Math.round(distance + random() * 2);
          let drift = startDelay;
          const servedAt = route.stops.map((s) => {
            drift = Math.max(0, drift + Math.round(random() * 2 - 0.8));
            return addMinutes(departure, s.offset + drift);
          });
          const startedAt = addMinutes(departure, startDelay);
          const endedAt = servedAt[servedAt.length - 1];
          insertService.run(
            id,
            driver.id,
            routeId,
            bus,
            departure.toISOString(),
            arrival.toISOString(),
            'done',
            addMinutes(departure, -10).toISOString(),
            JSON.stringify(['tires', 'brakes', 'lights', 'mirrors', 'doors_ramp', 'cleanliness']),
            'full',
            startOdo,
            endOdo,
            startedAt.toISOString(),
            endedAt.toISOString()
          );
          servedAt.forEach((t, i) => insertServed.run(id, i + 1, t.toISOString()));
        }
      }
    });
  });
}

/** Demo incidents and messages, attached to the driver's most recent past services. */
export function seedConversation(db: Db, now = new Date()): void {
  const hasData = db.prepare('SELECT COUNT(*) AS n FROM messages').get() as { n: number };
  if (hasData.n > 0) return;

  const today = startOfDay(now);
  const insertIncident = db.prepare(
    `INSERT INTO incidents (id, driver_id, service_id, type, line, description, status, depot_reply, location_label, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );
  const insertMessage = db.prepare(
    `INSERT INTO messages (id, driver_id, author, text, incident_id, sent_at, read_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  );

  transaction(db, () => {
    for (const { id: driverId, firstName } of DEMO_DRIVERS) {
      const past = db
        .prepare(
          `SELECT s.id, s.departure_at, r.line FROM services s JOIN routes r ON r.id = s.route_id
           WHERE s.driver_id = ? AND s.status = 'done' ORDER BY s.departure_at DESC LIMIT 12`
        )
        .all(driverId) as { id: string; departure_at: string; line: string }[];
      if (past.length < 9) continue;

      const after = (iso: string, minutes: number) =>
        addMinutes(new Date(iso), minutes).toISOString();
      const incidents = [
        {
          svc: past[0],
          type: 'breakdown',
          min: 12,
          status: 'open',
          label: 'Près de l’Hôpital régional',
          text: 'Voyant moteur allumé, je continue jusqu’au terminus.',
          reply: 'Un mécanicien vous attend au terminus.',
        },
        {
          svc: past[3],
          type: 'delay',
          min: 35,
          status: 'resolved',
          label: null,
          text: 'Travaux avenue Principale, retard de 10 min.',
          reply: null,
        },
        {
          svc: past[5],
          type: 'passenger',
          min: 20,
          status: 'resolved',
          label: null,
          text: 'Passager sans titre de transport refusant de descendre.',
          reply: 'Contrôleurs envoyés à l’arrêt Stade municipal.',
        },
        {
          svc: past[8],
          type: 'road_blocked',
          min: 15,
          status: 'resolved',
          label: null,
          text: 'Rond-point de la Gare fermé, déviation par la Cité administrative.',
          reply: null,
        },
      ];
      const incidentIds = incidents.map((inc) => {
        const id = randomUUID();
        insertIncident.run(
          id,
          driverId,
          inc.svc.id,
          inc.type,
          inc.svc.line,
          inc.text,
          inc.status,
          inc.reply,
          inc.label,
          after(inc.svc.departure_at, inc.min)
        );
        return id;
      });

      // Conversation around the open breakdown (already read)…
      const base = past[0].departure_at;
      const read = after(base, 20);
      insertMessage.run(
        randomUUID(),
        driverId,
        'depot',
        `Bonjour ${firstName}, bonne journée de service.`,
        null,
        after(base, -10),
        read
      );
      insertMessage.run(
        randomUUID(),
        driverId,
        'driver',
        'Bien reçu, merci.',
        null,
        after(base, -8),
        null
      );
      insertMessage.run(
        randomUUID(),
        driverId,
        'driver',
        null,
        incidentIds[0],
        after(base, 12),
        null
      );
      insertMessage.run(
        randomUUID(),
        driverId,
        'depot',
        'Signalement reçu. Un mécanicien vous attend au terminus.',
        null,
        after(base, 14),
        read
      );
      insertMessage.run(
        randomUUID(),
        driverId,
        'driver',
        'D’accord, je continue jusqu’au terminus.',
        null,
        after(base, 15),
        null
      );

      // …and two unread messages this morning (badge "2" on the Messages tab).
      const morning = new Date(Math.min(at(today, 6, 0).getTime(), addMinutes(now, -10).getTime()));
      insertMessage.run(
        randomUUID(),
        driverId,
        'depot',
        `Bonjour ${firstName}, votre planning du jour est confirmé.`,
        null,
        morning.toISOString(),
        null
      );
      insertMessage.run(
        randomUUID(),
        driverId,
        'depot',
        'Travaux avenue Principale ce matin. Prenez la déviation par la rue des Orangers.',
        null,
        addMinutes(morning, 5).toISOString(),
        null
      );
    }
  });
}

export function seedAll(db: Db, now = new Date()): void {
  seedReferenceData(db);
  ensureSchedule(db, now);
  seedConversation(db, now);
}
