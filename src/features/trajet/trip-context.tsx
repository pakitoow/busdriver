import { createContext, use, useEffect, useRef, useState, type ReactNode } from 'react';
import {
  cancelAnimation,
  Easing,
  useSharedValue,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { triggerHaptic } from '@/components/ui/pressable-3d';

import {
  DWELL_MS,
  INITIAL_PROGRESS,
  LAST_STOP_INDEX,
  LINE,
  SIM_SPEED,
  STOPS,
} from './data/line-7';
import { LEG_LENGTH, METERS_PER_UNIT, pointAtProgress } from './geometry';
import { locationSharing, worldToLatLng } from './services/location-sharing';

export type TripPhase = 'driving' | 'dwell' | 'done' | 'ended';

export type TripSummary = {
  departureMin: number;
  arrivalMin: number;
  delayMin: number;
  durationMin: number;
  servedCount: number;
  totalStops: number;
  distanceKm: number;
  reports: number;
};

type TripContextValue = {
  /** Position du bus : index d'arrêt fractionnaire, animé sur le thread UI. */
  progress: SharedValue<number>;
  phase: TripPhase;
  /** Arrêt vers lequel roule le bus (ou auquel il est arrêté). */
  nextStopIndex: number;
  servedCount: number;
  /** Heure simulée, en minutes depuis minuit. */
  clockMin: number;
  elapsedMin: number;
  etaMin: number;
  distanceToNextM: number;
  /** Écart estimé à l'arrivée au prochain arrêt (positif = retard). */
  delayMin: number;
  reports: number;
  lastSharedAt: number | null;
  serveStop: () => void;
  addReport: (kind: string) => void;
  endService: () => void;
  resetTrip: () => void;
  getSummary: () => TripSummary;
};

const TripContext = createContext<TripContextValue | null>(null);

const legDurationMs = (toIndex: number) =>
  ((STOPS[toIndex].minutes - STOPS[toIndex - 1].minutes) * 60_000) / SIM_SPEED;

/** Horaire théorique (minutes) correspondant à une position sur la ligne. */
export function scheduledMinutesAt(progress: number) {
  const i = Math.min(Math.floor(progress), LAST_STOP_INDEX - 1);
  const frac = progress - i;
  return STOPS[i].minutes + frac * (STOPS[i + 1].minutes - STOPS[i].minutes);
}

const INITIAL_NEXT_STOP = Math.ceil(INITIAL_PROGRESS);
const INITIAL_CLOCK = scheduledMinutesAt(INITIAL_PROGRESS);

export function TripProvider({ children }: { children: ReactNode }) {
  const progress = useSharedValue(INITIAL_PROGRESS);

  const [phase, setPhase] = useState<TripPhase>('driving');
  const [nextStopIndex, setNextStopIndex] = useState(INITIAL_NEXT_STOP);
  const [reports, setReports] = useState(0);
  const [fastForwardKey, setFastForwardKey] = useState(0);
  const [startedAt, setStartedAt] = useState(() => Date.now());
  const [now, setNow] = useState(() => Date.now());
  const [endedAt, setEndedAt] = useState<number | null>(null);
  const [progressSnapshot, setProgressSnapshot] = useState(INITIAL_PROGRESS);
  const [lastSharedAt, setLastSharedAt] = useState<number | null>(null);

  const dwellTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const fastForward = useRef(false);
  const nextStopRef = useRef(INITIAL_NEXT_STOP);
  const goToStop = (index: number) => {
    nextStopRef.current = index;
    setNextStopIndex(index);
  };

  const clearDwell = () => {
    if (dwellTimer.current) clearTimeout(dwellTimer.current);
    dwellTimer.current = null;
  };

  const validateStop = () => {
    clearDwell();
    fastForward.current = false;
    const index = nextStopRef.current;
    triggerHaptic('success');
    if (index >= LAST_STOP_INDEX) {
      setPhase('done');
      goToStop(LAST_STOP_INDEX + 1);
    } else {
      goToStop(index + 1);
      setPhase('driving');
    }
  };

  const onArrive = (index: number) => {
    if (index !== nextStopRef.current) return;
    setPhase('dwell');
    setProgressSnapshot(index);
    if (fastForward.current) {
      validateStop();
    } else {
      triggerHaptic('light');
      dwellTimer.current = setTimeout(validateStop, DWELL_MS);
    }
  };

  // --- Moteur de simulation : anime le bus vers le prochain arrêt -----------
  useEffect(() => {
    if (phase !== 'driving') return;
    const target = nextStopIndex;
    const remaining = Math.max(0, target - progress.value);
    const isFullLeg = remaining > 0.98;
    const duration = fastForward.current
      ? 1400
      : Math.max(300, remaining * legDurationMs(target));

    progress.value = withTiming(
      target,
      {
        duration,
        easing: isFullLeg || fastForward.current ? Easing.inOut(Easing.quad) : Easing.out(Easing.quad),
      },
      (finished) => {
        if (finished) scheduleOnRN(onArrive, target);
      },
    );
    return () => cancelAnimation(progress);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, nextStopIndex, fastForwardKey]);

  // --- Horloge + partage GPS ------------------------------------------------
  useEffect(() => {
    if (phase === 'ended') return;
    let tick = 0;
    const id = setInterval(() => {
      tick++;
      const p = progress.value;
      setNow(Date.now());
      setProgressSnapshot(p);

      if (tick % 2 === 0) {
        const here = pointAtProgress(p);
        const ahead = pointAtProgress(Math.min(p + 0.05, LAST_STOP_INDEX));
        const heading =
          (Math.atan2(ahead.x - here.x, -(ahead.y - here.y)) * 180) / Math.PI;
        locationSharing.publish({
          busNumber: LINE.busNumber,
          line: LINE.number,
          ...worldToLatLng(here.x, here.y),
          heading: (heading + 360) % 360,
          nextStopIndex: nextStopRef.current,
          timestamp: Date.now(),
        });
        setLastSharedAt(Date.now());
      }
    }, 1000);
    return () => clearInterval(id);
  }, [phase, progress]);

  useEffect(() => clearDwell, []);

  // --- Valeurs dérivées -----------------------------------------------------
  const clockMin = INITIAL_CLOCK + (((endedAt ?? now) - startedAt) / 60_000) * SIM_SPEED;
  const elapsedMin = clockMin - STOPS[0].minutes;
  const target = Math.min(nextStopIndex, LAST_STOP_INDEX);
  const remainingLeg = Math.max(0, target - progressSnapshot);
  const legMinutes = target > 0 ? STOPS[target].minutes - STOPS[target - 1].minutes : 0;
  const etaMin = phase === 'driving' ? remainingLeg * legMinutes : 0;
  const distanceToNextM = remainingLeg * LEG_LENGTH * METERS_PER_UNIT;
  const delayMin = clockMin + etaMin - STOPS[target].minutes;
  const servedCount = Math.min(nextStopIndex, STOPS.length);

  const value: TripContextValue = {
    progress,
    phase,
    nextStopIndex: target,
    servedCount,
    clockMin,
    elapsedMin,
    etaMin,
    distanceToNextM,
    delayMin,
    reports,
    lastSharedAt,
    serveStop: () => {
      if (phase === 'dwell') {
        validateStop();
      } else if (phase === 'driving') {
        fastForward.current = true;
        setFastForwardKey((k) => k + 1);
      }
    },
    addReport: () => {
      // TODO(api): envoyer le signalement.
      setReports((r) => r + 1);
    },
    endService: () => {
      clearDwell();
      cancelAnimation(progress);
      setProgressSnapshot(progress.value);
      setEndedAt(Date.now());
      setPhase('ended');
    },
    resetTrip: () => {
      clearDwell();
      cancelAnimation(progress);
      fastForward.current = false;
      progress.set(INITIAL_PROGRESS);
      setProgressSnapshot(INITIAL_PROGRESS);
      goToStop(INITIAL_NEXT_STOP);
      setReports(0);
      const t = Date.now();
      setStartedAt(t);
      setNow(t);
      setEndedAt(null);
      setLastSharedAt(null);
      setPhase('driving');
    },
    getSummary: () => {
      const traveled = Math.min(progressSnapshot, LAST_STOP_INDEX);
      return {
        departureMin: STOPS[0].minutes,
        arrivalMin: clockMin,
        delayMin: Math.round(clockMin - scheduledMinutesAt(traveled)),
        durationMin: Math.round(elapsedMin),
        servedCount,
        totalStops: STOPS.length,
        distanceKm: (traveled * LEG_LENGTH * METERS_PER_UNIT) / 1000,
        reports,
      };
    },
  };

  return <TripContext value={value}>{children}</TripContext>;
}

export function useTrip() {
  const ctx = use(TripContext);
  if (!ctx) throw new Error('useTrip doit être utilisé dans <TripProvider>.');
  return ctx;
}
