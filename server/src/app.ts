import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { HTTPException } from 'hono/http-exception';
import { logger } from 'hono/logger';
import { z } from 'zod';

import {
  createSession,
  deleteSession,
  LoginLimiter,
  requireAuth,
  verifyPassword,
  type AuthEnv,
} from './auth.ts';
import type { Db } from './db.ts';
import { findByMatricule, getDriver, updateSettings } from './domain/drivers.ts';
import { INCIDENT_TYPES, listIncidents, reportIncident } from './domain/incidents.ts';
import { listMessages, markAllRead, sendMessage, unreadCount } from './domain/messages.ts';
import {
  FUEL_LEVELS,
  finishService,
  getCurrentService,
  getHistory,
  getReport,
  getService,
  getStops,
  listServices,
  recordPosition,
  serveStop,
  startService,
  submitVehicleCheck,
  VEHICLE_CHECK_ITEMS,
} from './domain/services.ts';
import { HttpError } from './errors.ts';
import { addDays, parseDayKey } from './time.ts';
import { validate } from './validation.ts';

export type AppOptions = {
  db: Db;
  /** Injectable clock so tests can control "now". */
  clock?: () => Date;
  logRequests?: boolean;
};

const coordsSchema = z.object({
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
});

const odometerSchema = z
  .number({ error: 'Kilométrage invalide.' })
  .int('Le kilométrage doit être un nombre entier.')
  .min(0, 'Kilométrage invalide.')
  .max(5_000_000, 'Kilométrage invalide.');

const MAX_RANGE_DAYS = 62;

export function createApp({ db, clock = () => new Date(), logRequests = false }: AppOptions) {
  const app = new Hono();
  const limiter = new LoginLimiter();

  if (logRequests) app.use(logger());
  app.use('/api/*', cors());

  app.get('/api/health', (c) => c.json({ ok: true }));

  // Auth ---------------------------------------------------------------------------

  app.post(
    '/api/auth/login',
    validate(
      'json',
      z.object({
        matricule: z.string().trim().min(1, 'Entrez votre matricule.').max(32),
        password: z.string().min(1, 'Entrez votre mot de passe.').max(128),
      })
    ),
    (c) => {
      const { matricule, password } = c.req.valid('json');
      const key = matricule.toUpperCase();
      limiter.assertAllowed(key);
      const found = findByMatricule(db, matricule);
      if (!found || !verifyPassword(password, found.passwordHash)) {
        limiter.recordFailure(key);
        throw new HttpError(401, 'invalid_credentials', 'Matricule ou mot de passe incorrect.');
      }
      limiter.reset(key);
      const token = createSession(db, found.driver.id, clock());
      return c.json({ token, driver: found.driver });
    }
  );

  // Everything below requires a session.
  const api = new Hono<AuthEnv>();
  api.use(requireAuth(db, clock));

  api.post('/auth/logout', (c) => {
    deleteSession(db, c.get('token'));
    return c.body(null, 204);
  });

  // Driver ---------------------------------------------------------------------------

  api.get('/me', (c) => c.json(getDriver(db, c.get('driverId'))));

  api.patch(
    '/me/settings',
    validate('json', z.object({ notificationsEnabled: z.boolean() })),
    (c) => c.json(updateSettings(db, c.get('driverId'), c.req.valid('json')))
  );

  api.get(
    '/me/history',
    validate('query', z.object({ days: z.coerce.number().int().min(1).max(60).default(10) })),
    (c) => c.json(getHistory(db, c.get('driverId'), c.req.valid('query').days))
  );

  // Services ---------------------------------------------------------------------------

  api.get(
    '/services',
    validate(
      'query',
      z.object({
        from: z.string({ error: 'Paramètre "from" requis (AAAA-MM-JJ).' }),
        to: z.string().optional(),
      })
    ),
    (c) => {
      const query = c.req.valid('query');
      const from = parseDayKey(query.from);
      const to = query.to ? parseDayKey(query.to) : from;
      if (!from || !to || to < from) {
        throw new HttpError(400, 'invalid_request', 'Dates invalides (format AAAA-MM-JJ).');
      }
      if (addDays(from, MAX_RANGE_DAYS) < to) {
        throw new HttpError(400, 'invalid_request', `Période limitée à ${MAX_RANGE_DAYS} jours.`);
      }
      // "to" is inclusive.
      return c.json(listServices(db, c.get('driverId'), from, addDays(to, 1)));
    }
  );

  api.get('/services/current', (c) => c.json(getCurrentService(db, c.get('driverId'))));

  api.get('/services/:id', (c) => c.json(getService(db, c.get('driverId'), c.req.param('id'))));

  api.get('/services/:id/stops', (c) => c.json(getStops(db, c.get('driverId'), c.req.param('id'))));

  api.post(
    '/services/:id/vehicle-check',
    validate(
      'json',
      z.object({
        checkedItems: z.array(z.enum(VEHICLE_CHECK_ITEMS)).max(VEHICLE_CHECK_ITEMS.length),
        odometerKm: odometerSchema,
        fuelLevel: z.enum(FUEL_LEVELS, { error: 'Indiquez le niveau de carburant.' }),
      })
    ),
    (c) =>
      c.json(
        submitVehicleCheck(db, c.get('driverId'), c.req.param('id'), c.req.valid('json'), clock())
      )
  );

  api.post('/services/:id/start', (c) =>
    c.json(startService(db, c.get('driverId'), c.req.param('id'), clock()))
  );

  api.post(
    '/services/:id/stops/:position/serve',
    validate('param', z.object({ id: z.string(), position: z.coerce.number().int().min(1) })),
    (c) => {
      const { id, position } = c.req.valid('param');
      return c.json(serveStop(db, c.get('driverId'), id, position, clock()));
    }
  );

  api.post('/services/:id/position', validate('json', coordsSchema), (c) => {
    recordPosition(db, c.get('driverId'), c.req.param('id'), c.req.valid('json'), clock());
    return c.body(null, 204);
  });

  api.get('/services/:id/report', (c) =>
    c.json(getReport(db, c.get('driverId'), c.req.param('id'), clock()))
  );

  api.post(
    '/services/:id/finish',
    validate('json', z.object({ endOdometerKm: odometerSchema })),
    (c) =>
      c.json(
        finishService(
          db,
          c.get('driverId'),
          c.req.param('id'),
          c.req.valid('json').endOdometerKm,
          clock()
        )
      )
  );

  // Incidents ---------------------------------------------------------------------------

  api.get('/incidents', (c) => c.json(listIncidents(db, c.get('driverId'))));

  api.post(
    '/incidents',
    validate(
      'json',
      z.object({
        type: z.enum(INCIDENT_TYPES, { error: 'Choisissez un type d’incident.' }),
        description: z
          .string()
          .max(1000, 'Description trop longue (1000 caractères max).')
          .optional(),
        serviceId: z.string().optional(),
        location: z
          .object({ label: z.string().min(1).max(200), coords: coordsSchema.optional() })
          .optional(),
      })
    ),
    (c) => c.json(reportIncident(db, c.get('driverId'), c.req.valid('json'), clock()), 201)
  );

  // Messages ---------------------------------------------------------------------------

  api.get('/messages', (c) => c.json(listMessages(db, c.get('driverId'))));

  api.post(
    '/messages',
    validate(
      'json',
      z.object({
        text: z
          .string()
          .trim()
          .min(1, 'Le message est vide.')
          .max(1000, 'Message trop long (1000 caractères max).'),
      })
    ),
    (c) => c.json(sendMessage(db, c.get('driverId'), c.req.valid('json').text, clock()), 201)
  );

  api.get('/messages/unread-count', (c) => c.json({ count: unreadCount(db, c.get('driverId')) }));

  api.post('/messages/read', (c) => {
    markAllRead(db, c.get('driverId'), clock());
    return c.body(null, 204);
  });

  app.route('/api', api);

  // Errors ---------------------------------------------------------------------------

  app.notFound((c) => c.json({ error: { code: 'not_found', message: 'Route introuvable.' } }, 404));

  app.onError((err, c) => {
    if (err instanceof HttpError) {
      return c.json({ error: { code: err.code, message: err.message } }, err.status);
    }
    // Malformed JSON body, etc.
    if (err instanceof HTTPException && err.status < 500) {
      return c.json(
        { error: { code: 'invalid_request', message: 'Requête invalide.' } },
        err.status
      );
    }
    console.error(err);
    return c.json({ error: { code: 'internal', message: 'Erreur du serveur. Réessayez.' } }, 500);
  });

  return app;
}
