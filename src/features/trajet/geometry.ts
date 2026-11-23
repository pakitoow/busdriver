import { LAST_STOP_INDEX, LINE, ROUTE_POINTS, STOPS } from './data/line-7';

// Pré-calculs du tracé (tableaux simples : capturables par les worklets).
const XS = ROUTE_POINTS.map((p) => p[0]);
const YS = ROUTE_POINTS.map((p) => p[1]);
const CUM: number[] = [0];
for (let i = 1; i < ROUTE_POINTS.length; i++) {
  CUM.push(CUM[i - 1] + Math.hypot(XS[i] - XS[i - 1], YS[i] - YS[i - 1]));
}

export const ROUTE_LENGTH = CUM[CUM.length - 1];
/** Les arrêts sont répartis régulièrement le long du tracé. */
export const LEG_LENGTH = ROUTE_LENGTH / LAST_STOP_INDEX;
export const METERS_PER_UNIT = LINE.totalMeters / ROUTE_LENGTH;

export type Point = { x: number; y: number };

export type RouteSegment = {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  /** Distance cumulée au début du segment. */
  start: number;
  length: number;
};

/** Segments du tracé (tous horizontaux ou verticaux). */
export const ROUTE_SEGMENTS: RouteSegment[] = XS.slice(1).map((_, k) => ({
  x0: XS[k],
  y0: YS[k],
  x1: XS[k + 1],
  y1: YS[k + 1],
  start: CUM[k],
  length: CUM[k + 1] - CUM[k],
}));

/** Point du tracé situé à la distance `d` (unités monde) du départ. */
export function pointAtDistance(d: number): Point {
  'worklet';
  const dist = Math.min(Math.max(d, 0), CUM[CUM.length - 1]);
  let i = 1;
  while (i < CUM.length - 1 && CUM[i] < dist) i++;
  const segLen = CUM[i] - CUM[i - 1];
  const t = segLen === 0 ? 0 : (dist - CUM[i - 1]) / segLen;
  return {
    x: XS[i - 1] + (XS[i] - XS[i - 1]) * t,
    y: YS[i - 1] + (YS[i] - YS[i - 1]) * t,
  };
}

/** `progress` = index d'arrêt fractionnaire (3.4 = 40 % entre l'arrêt 3 et 4). */
export function pointAtProgress(progress: number): Point {
  'worklet';
  return pointAtDistance(progress * LEG_LENGTH);
}

export const STOP_POINTS: Point[] = STOPS.map((_, i) => pointAtDistance(i * LEG_LENGTH));

/**
 * Projection d'un point du plan incliné vers l'écran.
 * Reproduit `transform: [perspective(p), rotateX(θ), scale(s)]` autour de l'origine.
 */
export function projectOnTiltedPlane(
  x: number,
  y: number,
  tiltDeg: number,
  scale: number,
  perspective: number,
): { x: number; y: number; depth: number } {
  'worklet';
  const theta = (tiltDeg * Math.PI) / 180;
  const sx = x * scale;
  const sy = y * scale;
  const z = sy * Math.sin(theta);
  const k = perspective / (perspective - z);
  return { x: sx * k, y: sy * Math.cos(theta) * k, depth: k };
}
