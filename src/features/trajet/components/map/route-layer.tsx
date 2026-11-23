import { memo, useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';

import { colors } from '@/constants/theme';

import { LAST_STOP_INDEX } from '../../data/line-7';
import {
  LEG_LENGTH,
  pointAtDistance,
  pointAtProgress,
  ROUTE_SEGMENTS,
  STOP_POINTS,
  type RouteSegment,
} from '../../geometry';

const LINE = 8;
const CASING = 14;
const TRAVELED = '#AEB9C7';

/** Rectangle (coins arrondis) couvrant un segment axial, avec débord pour les jonctions. */
function segmentRect(s: RouteSegment, thickness: number) {
  const half = thickness / 2;
  return {
    left: Math.min(s.x0, s.x1) - half,
    top: Math.min(s.y0, s.y1) - half,
    width: Math.abs(s.x1 - s.x0) + thickness,
    height: Math.abs(s.y1 - s.y0) + thickness,
    borderRadius: half,
  };
}

/** Tracé de la ligne : liseré blanc + trait marine + portion déjà parcourue en gris. */
export function RouteLayer({ progress }: { progress: SharedValue<number> }) {
  return (
    <>
      <StaticRoute />
      {ROUTE_SEGMENTS.map((s, i) => (
        <TraveledSegment key={i} segment={s} progress={progress} />
      ))}
      <FlowPulse progress={progress} />
    </>
  );
}

const StaticRoute = memo(function StaticRoute() {
  return (
    <>
      {ROUTE_SEGMENTS.map((s, i) => (
        <View key={`c${i}`} style={[styles.abs, styles.casing, segmentRect(s, CASING)]} />
      ))}
      {ROUTE_SEGMENTS.map((s, i) => (
        <View key={`l${i}`} style={[styles.abs, { backgroundColor: colors.marine }, segmentRect(s, LINE)]} />
      ))}
    </>
  );
});

function TraveledSegment({ segment: s, progress }: { segment: RouteSegment; progress: SharedValue<number> }) {
  const style = useAnimatedStyle(() => {
    const len = Math.min(Math.max(progress.value * LEG_LENGTH - s.start, 0), s.length);
    const half = LINE / 2;
    const horizontal = s.y0 === s.y1;
    const forward = horizontal ? s.x1 > s.x0 : s.y1 > s.y0;
    if (horizontal) {
      return {
        opacity: len > 0 ? 1 : 0,
        left: (forward ? s.x0 : s.x0 - len) - half,
        top: s.y0 - half,
        width: len + LINE,
        height: LINE,
      };
    }
    return {
      opacity: len > 0 ? 1 : 0,
      left: s.x0 - half,
      top: (forward ? s.y0 : s.y0 - len) - half,
      width: LINE,
      height: len + LINE,
    };
  });
  return <Animated.View style={[styles.abs, styles.traveled, style]} />;
}

/** Impulsion lumineuse qui file du bus vers le prochain arrêt : indique le sens de marche. */
function FlowPulse({ progress }: { progress: SharedValue<number> }) {
  const t = useSharedValue(0);
  useEffect(() => {
    t.value = withRepeat(withTiming(1, { duration: 1800, easing: Easing.inOut(Easing.cubic) }), -1);
  }, [t]);

  const style = useAnimatedStyle(() => {
    const from = progress.value * LEG_LENGTH;
    const to = Math.min(Math.floor(progress.value + 0.999), LAST_STOP_INDEX) * LEG_LENGTH;
    const p = pointAtDistance(from + (to - from) * t.value);
    return {
      opacity: to - from < 4 ? 0 : Math.sin(Math.PI * t.value),
      transform: [{ translateX: p.x - 4 }, { translateY: p.y - 4 }],
    };
  });
  return <Animated.View style={[styles.abs, styles.pulse, style]} />;
}

/** Points d'arrêt : desservis (gris), à venir (blanc cerclé marine), terminus (anneau). */
export function StopDots({ nextStopIndex }: { nextStopIndex: number }) {
  return STOP_POINTS.map((p, i) => {
    if (i === nextStopIndex) return null;
    const served = i < nextStopIndex;
    const terminus = i === LAST_STOP_INDEX || i === 0;
    const size = terminus ? 18 : served ? 10 : 14;
    return (
      <View
        key={i}
        style={[
          styles.abs,
          styles.stop,
          { left: p.x - size / 2, top: p.y - size / 2, width: size, height: size, borderRadius: size / 2 },
          served
            ? { backgroundColor: TRAVELED, borderColor: colors.blanc, borderWidth: 2 }
            : { borderWidth: terminus ? 5 : 3.5 },
        ]}
      />
    );
  });
}

/** Prochain arrêt au sol : pastille ambre + onde pulsée. */
export function NextStopGround({ index }: { index: number }) {
  const pulse = useSharedValue(0);
  useEffect(() => {
    pulse.value = withRepeat(withTiming(1, { duration: 1600, easing: Easing.out(Easing.quad) }), -1);
  }, [pulse]);
  const ring = useAnimatedStyle(() => ({
    opacity: 0.55 * (1 - pulse.value),
    transform: [{ scale: 0.6 + pulse.value * 1.6 }],
  }));

  const p = STOP_POINTS[Math.min(index, LAST_STOP_INDEX)];
  return (
    <View style={[styles.abs, { left: p.x - 30, top: p.y - 30 }, styles.groundBox]}>
      <Animated.View style={[styles.nextRing, ring]} />
      <View style={styles.nextDot} />
    </View>
  );
}

/** Halo du bus au sol + ondes « partage GPS ». */
export function BusGround({ progress }: { progress: SharedValue<number> }) {
  const wave = useSharedValue(0);
  useEffect(() => {
    wave.value = withRepeat(withTiming(1, { duration: 2200, easing: Easing.out(Easing.cubic) }), -1);
  }, [wave]);

  const position = useAnimatedStyle(() => {
    const p = pointAtProgress(progress.value);
    return { transform: [{ translateX: p.x - 40 }, { translateY: p.y - 40 }] };
  });
  const waveStyle = useAnimatedStyle(() => ({
    opacity: 0.5 * (1 - wave.value),
    transform: [{ scale: 0.3 + wave.value * 1.1 }],
  }));

  return (
    <Animated.View style={[styles.abs, styles.busGround, position]}>
      <Animated.View style={[styles.wave, waveStyle]} />
      <View style={styles.halo} />
      <View style={styles.contact} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  abs: { position: 'absolute', left: 0, top: 0 },
  casing: {
    backgroundColor: colors.blanc,
    boxShadow: `0px 2px 6px ${colors.marine}26`,
  },
  traveled: { backgroundColor: TRAVELED, borderRadius: LINE / 2 },
  pulse: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.ambre,
    boxShadow: `0px 0px 8px ${colors.ambre}`,
  },
  stop: {
    backgroundColor: colors.blanc,
    borderColor: colors.marine,
  },
  groundBox: {
    width: 60,
    height: 60,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nextRing: {
    position: 'absolute',
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.ambre,
  },
  nextDot: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: colors.ambre,
    borderWidth: 4,
    borderColor: colors.marine,
  },
  busGround: {
    width: 80,
    height: 80,
    alignItems: 'center',
    justifyContent: 'center',
  },
  wave: {
    position: 'absolute',
    width: 80,
    height: 80,
    borderRadius: 40,
    borderWidth: 2,
    borderColor: colors.ambre,
    backgroundColor: `${colors.ambre}22`,
  },
  halo: {
    position: 'absolute',
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: `${colors.ambre}55`,
  },
  contact: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.texteSecondaire,
  },
});
