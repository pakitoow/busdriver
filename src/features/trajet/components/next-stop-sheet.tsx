import { useEffect } from 'react';
import { Pressable, StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import Animated, {
  Easing,
  FadeIn,
  FlipInEasyX,
  SlideInDown,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';

import { AppText } from '@/components/ui/app-text';
import { Icon } from '@/components/ui/icon';
import { Pressable3D } from '@/components/ui/pressable-3d';
import { shadows } from '@/components/ui/shadows';
import { colors, radius, spacing } from '@/constants/theme';

import { LAST_STOP_INDEX, STOPS } from '../data/line-7';
import type { TripPhase } from '../trip-context';
import { formatDistance } from '../utils/format';

type NextStopSheetProps = {
  phase: TripPhase;
  nextStopIndex: number;
  progress: SharedValue<number>;
  etaMin: number;
  distanceToNextM: number;
  delayMin: number;
  onLayout?: (e: LayoutChangeEvent) => void;
  onReport: () => void;
  onServe: () => void;
  onShowItinerary: () => void;
  onFinish: () => void;
};

export function NextStopSheet({
  phase,
  nextStopIndex,
  progress,
  etaMin,
  distanceToNextM,
  delayMin,
  onLayout,
  onReport,
  onServe,
  onShowItinerary,
  onFinish,
}: NextStopSheetProps) {
  const stop = STOPS[Math.min(nextStopIndex, LAST_STOP_INDEX)];
  const finished = phase === 'done' || phase === 'ended';

  const caption =
    phase === 'dwell'
      ? 'À l’arrêt'
      : phase === 'done'
        ? 'Terminus atteint'
        : phase === 'ended'
          ? 'Service interrompu'
          : 'Prochain arrêt';

  const meta =
    phase === 'dwell'
      ? 'Montée et descente des voyageurs'
      : finished
        ? 'Tous les voyageurs sont descendus ?'
        : `dans ${Math.max(1, Math.ceil(etaMin))} min · ${formatDistance(distanceToNextM)}`;

  return (
    <Animated.View
      entering={SlideInDown.delay(250).springify().damping(18)}
      onLayout={onLayout}
      style={[styles.sheet, shadows.lg]}>
      <View style={styles.handle} />

      <View style={styles.rowBetween}>
        <AppText variant="overline" color={colors.texteSecondaire}>
          {caption}
        </AppText>
        <DelayPill delayMin={delayMin} />
      </View>

      <Animated.View key={stop.id} entering={FlipInEasyX.duration(550)}>
        <AppText variant="display" numberOfLines={1}>
          {stop.name}
        </AppText>
      </Animated.View>

      <View style={styles.metaRow}>
        <Icon name="clock" size={16} color={colors.texteSecondaire} />
        <AppText color={colors.texteSecondaire}>{meta}</AppText>
      </View>

      <View style={styles.progressBlock}>
        <View style={styles.rowBetween}>
          <AppText variant="caption" color={colors.texteSecondaire}>
            Arrêt {Math.min(nextStopIndex + 1, STOPS.length)} sur {STOPS.length}
          </AppText>
          <Pressable onPress={onShowItinerary} hitSlop={10} style={styles.link}>
            <AppText variant="label">Voir l’itinéraire</AppText>
            <Icon name="chevronRight" size={14} color={colors.marine} bold />
          </Pressable>
        </View>
        <ProgressBar progress={progress} />
      </View>

      <View style={styles.actions}>
        <Pressable3D containerStyle={styles.flexOne} style={[styles.button, styles.secondary]} onPress={onReport}>
          <Icon name="warning" size={18} color={colors.marine} />
          <AppText variant="bodyBold">Signaler</AppText>
        </Pressable3D>

        {finished ? (
          <Pressable3D
            containerStyle={styles.flexPrimary}
            style={[styles.button, styles.primary, shadows.amber]}
            haptic="medium"
            onPress={onFinish}>
            <Icon name="flag" size={18} color={colors.marine} />
            <AppText variant="bodyBold">{phase === 'ended' ? 'Récapitulatif' : 'Terminer le service'}</AppText>
          </Pressable3D>
        ) : (
          <ServeButton highlight={phase === 'dwell'} onPress={onServe} />
        )}
      </View>
    </Animated.View>
  );
}

function DelayPill({ delayMin }: { delayMin: number }) {
  const rounded = Math.round(delayMin);
  const late = rounded > 3;
  const early = rounded < -1;
  const label = late ? `Retard +${rounded} min` : early ? `En avance ${-rounded} min` : 'À l’heure';
  return (
    <Animated.View
      key={label}
      entering={FadeIn}
      style={[styles.pill, { backgroundColor: late ? colors.alerteFond : colors.succesFond }]}>
      <AppText variant="label" color={late ? colors.alerte : colors.succes}>
        {label}
      </AppText>
    </Animated.View>
  );
}

function ProgressBar({ progress }: { progress: SharedValue<number> }) {
  const shine = useSharedValue(0);
  useEffect(() => {
    shine.value = withRepeat(
      withSequence(withTiming(1, { duration: 1600, easing: Easing.inOut(Easing.quad) }), withTiming(1, { duration: 900 })),
      -1,
    );
  }, [shine]);

  const fill = useAnimatedStyle(() => ({
    width: `${Math.min(100, Math.max(3, ((progress.value + 1) / STOPS.length) * 100))}%`,
  }));
  const shineStyle = useAnimatedStyle(() => ({
    left: `${-30 + shine.value * 130}%`,
    opacity: shine.value < 1 ? 0.7 : 0,
  }));

  return (
    <View style={styles.track}>
      <Animated.View style={[styles.fill, fill]}>
        <Animated.View style={[styles.shine, shineStyle]} />
      </Animated.View>
    </View>
  );
}

/** Bouton principal ; il « respire » quand le bus est à quai pour inviter à valider. */
function ServeButton({ highlight, onPress }: { highlight: boolean; onPress: () => void }) {
  const glow = useSharedValue(0);
  useEffect(() => {
    glow.value = highlight
      ? withRepeat(withTiming(1, { duration: 700, easing: Easing.inOut(Easing.quad) }), -1, true)
      : withTiming(0);
  }, [highlight, glow]);

  const glowStyle = useAnimatedStyle(() => ({
    opacity: glow.value * 0.55,
    transform: [{ scaleX: 1 + glow.value * 0.06 }, { scaleY: 1 + glow.value * 0.22 }],
  }));

  return (
    <View style={styles.flexPrimary}>
      <Animated.View pointerEvents="none" style={[styles.glow, glowStyle]} />
      <Pressable3D style={[styles.button, styles.primary, shadows.amber]} haptic="success" onPress={onPress}>
        <Icon name="check" size={18} color={colors.marine} bold />
        <AppText variant="bodyBold">Arrêt desservi</AppText>
      </Pressable3D>
    </View>
  );
}

const styles = StyleSheet.create({
  sheet: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: colors.blanc,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    paddingHorizontal: spacing(2.5),
    paddingTop: spacing(1),
    paddingBottom: spacing(2),
    gap: spacing(1),
  },
  handle: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.bordure,
    marginBottom: spacing(1),
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  pill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  progressBlock: { gap: spacing(1), marginTop: spacing(1.5) },
  link: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  track: {
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.bordure,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: 4,
    backgroundColor: colors.ambre,
    overflow: 'hidden',
  },
  shine: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: '30%',
    backgroundColor: '#FFFFFF80',
    transform: [{ skewX: '-20deg' }],
  },
  actions: { flexDirection: 'row', gap: spacing(1.5), marginTop: spacing(2) },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing(1),
    height: 54,
    borderRadius: radius.md,
    paddingHorizontal: spacing(2),
  },
  secondary: {
    borderWidth: 1.5,
    borderColor: colors.bordure,
    backgroundColor: colors.blanc,
  },
  primary: { backgroundColor: colors.ambre },
  flexOne: { flex: 1 },
  flexPrimary: { flex: 1.5 },
  glow: {
    ...StyleSheet.absoluteFill,
    borderRadius: radius.md,
    backgroundColor: colors.ambre,
  },
});
