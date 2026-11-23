/**
 * Données fictives de la ligne 7 — à remplacer par l'API.
 * Les coordonnées du tracé sont exprimées dans le repère de la carte stylisée
 * (unités « monde »), pas en latitude / longitude.
 */

export type Stop = {
  id: string;
  name: string;
  /** Horaire théorique, ex. "07:45". */
  time: string;
  /** Minutes depuis minuit, pour les calculs. */
  minutes: number;
};

export const LINE = {
  number: '7',
  origin: 'Centre-ville',
  destination: 'Campus universitaire',
  busNumber: '214',
  /** Distance totale du parcours, en mètres. */
  totalMeters: 18_400,
} as const;

const RAW_STOPS: [string, string][] = [
  ['Terminus Centre-ville', '07:30'],
  ['Hôtel de ville', '07:33'],
  ['Rue des Orangers', '07:37'],
  ['Hôpital régional', '07:41'],
  ['Place du Marché', '07:45'],
  ['Parc municipal', '07:49'],
  ['Lycée technique', '07:53'],
  ['Quartier des Jardins', '07:57'],
  ['Stade municipal', '08:01'],
  ['Rond-point de la Gare', '08:05'],
  ['Cité administrative', '08:09'],
  ['Résidence universitaire', '08:14'],
  ['Faculté des sciences', '08:19'],
  ['Campus universitaire', '08:25'],
];

export const STOPS: Stop[] = RAW_STOPS.map(([name, time], i) => {
  const [h, m] = time.split(':').map(Number);
  return { id: `stop-${i}`, name, time, minutes: h * 60 + m };
});

export const LAST_STOP_INDEX = STOPS.length - 1;

/** Durée théorique du service, en minutes. */
export const SCHEDULED_DURATION_MIN = STOPS[LAST_STOP_INDEX].minutes - STOPS[0].minutes;

// --- Carte stylisée -------------------------------------------------------

/** Rues verticales (x) et horizontales (y) de la grille, en unités monde. */
export const STREET_X = [70, 210, 350, 490, 630];
export const STREET_Y = [90, 240, 390, 540, 690, 840, 990];
export const STREET_STEP_X = 140;
export const STREET_STEP_Y = 150;
/** La grande avenue horizontale. */
export const AVENUE_Y = 540;

/** Tracé de la ligne, le long des rues. */
export const ROUTE_POINTS: readonly [number, number][] = [
  [70, 990],
  [70, 690],
  [210, 690],
  [210, 540],
  [350, 540],
  [350, 390],
  [490, 390],
  [490, 240],
  [630, 240],
  [630, 90],
  [760, 90],
];

// --- Simulation --------------------------------------------------------------

/** Accélération de la simulation : 1 s réelle = 6 s de service. */
export const SIM_SPEED = 6;
/** Position de départ du bus : 40 % du tronçon Hôpital régional → Place du Marché. */
export const INITIAL_PROGRESS = 3.4;
/** Temps d'arrêt (réel) avant que l'arrêt soit validé automatiquement. */
export const DWELL_MS = 3000;
