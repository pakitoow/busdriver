import { router } from 'expo-router';
import { useEffect } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, {
  Easing,
  FadeInDown,
  FlipInEasyX,
  interpolate,
  scrollTo,
  useAnimatedRef,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withTiming,
  Extrapolation,
  type SharedValue,
} from 'react-native-reanimated';
import { scheduleOnUI } from 'react-native-worklets';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/ui/app-text';
import { Icon } from '@/components/ui/icon';
import { Pressable3D } from '@/components/ui/pressable-3d';
import { shadows } from '@/components/ui/shadows';
import { colors, fonts, radius, spacing } from '@/constants/theme';

import { LAST_STOP_INDEX, LINE, SCHEDULED_DURATION_MIN, STOPS, type Stop } from '../data/line-7';
import { useTrip, type TripPhase } from '../trip-context';

const ROW_HEIGHT = 46;
const LIST_TOP = 168;

export function ItineraireScreen() {
  const trip = useTrip();
  const insets = useSafeAreaInsets();
  const scrollRef = useAnimatedRef<Animated.ScrollView>();
  const scrollY = useSharedValue(0);
  const { height: windowHeight } = useWindowDimensions();

  const current = trip.phase === 'done' ? LAST_STOP_INDEX + 1 : trip.nextStopIndex;

  const onScroll = useAnimatedScrollHandler((e) => {
    scrollY.value = e.contentOffset.y;
  });

  // Amène l'arrêt en cours au milieu de l'écran s'il est trop bas (n'agit pas sinon).
  useEffect(() => {
    const target = Math.max(0, LIST_TOP + current * ROW_HEIGHT - windowHeight * 0.45);
    if (target === 0) return;
    const id = setTimeout(() => {
      scheduleOnUI(() => {
        scrollTo(scrollRef, 0, target, true);
      });
    }, 700);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <View style={styles.container}>
      <Animated.ScrollView
        ref={scrollRef}
        onScroll={onScroll}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.content, { paddingTop: insets.top + spacing(2) }]}>
        <Animated.View entering={FadeInDown.springify().damping(16)} style={styles.header}>
          <Pressable3D
            style={[styles.back, shadows.sm]}
            onPress={() => (router.canGoBack() ? router.back() : router.replace('/trajet'))}
            accessibilityLabel="Retour">
            <Icon name="chevronLeft" size={20} color={colors.marine} bold />
          </Pressable3D>
          <View style={styles.flex}>
            <AppText variant="display">Itinéraire</AppText>
            <AppText color={colors.texteSecondaire}>
              Ligne {LINE.number} · vers {LINE.destination}
            </AppText>
          </View>
        </Animated.View>

        <View style={styles.chips}>
          {[`${STOPS.length} arrêts`, `${SCHEDULED_DURATION_MIN} min`, `Bus n° ${LINE.busNumber}`].map((label, i) => (
            <Animated.View
              key={label}
              entering={FadeInDown.delay(120 + i * 70).springify()}
              style={styles.chip}>
              <AppText variant="label">{label}</AppText>
            </Animated.View>
          ))}
        </View>

        <Animated.View entering={FlipInEasyX.delay(200).duration(650)} style={[styles.card, shadows.sm]}>
          {STOPS.map((stop, i) => (
            <StopRow
              key={stop.id}
              stop={stop}
              index={i}
              current={current}
              phase={trip.phase}
              etaMin={trip.etaMin}
              scrollY={scrollY}
            />
          ))}
        </Animated.View>
      </Animated.ScrollView>
    </View>
  );
}

type StopRowProps = {
  stop: Stop;
  index: number;
  current: number;
  phase: TripPhase;
  etaMin: number;
  scrollY: SharedValue<number>;
};

function StopRow({ stop, index, current, phase, etaMin, scrollY }: StopRowProps) {
  const served = index < current;
  const isCurrent = index === current;
  const isLast = index === LAST_STOP_INDEX;
  const isFirst = index === 0;

  // Effet « cylindre » : les lignes basculent en arrière en sortant par le haut.
  const tiltStyle = useAnimatedStyle(() => {
    const y = LIST_TOP + index * ROW_HEIGHT - scrollY.value;
    return {
      opacity: interpolate(y, [-ROW_HEIGHT * 1.5, 40], [0, 1], Extrapolation.CLAMP),
      transform: [
        { perspective: 500 },
        { rotateX: `${interpolate(y, [-ROW_HEIGHT * 1.5, 40], [70, 0], Extrapolation.CLAMP)}deg` },
        { scale: interpolate(y, [-ROW_HEIGHT * 1.5, 40], [0.9, 1], Extrapolation.CLAMP) },
      ],
    };
  });

  const lineAbove = isFirst ? 'transparent' : index <= current ? colors.marine : colors.bordure;
  const lineBelow = isLast ? 'transparent' : index < current ? colors.marine : colors.bordure;

  return (
    <Animated.View entering={FadeInDown.delay(260 + index * 40).springify().damping(15)}>
      <Animated.View style={[styles.row, isCurrent && styles.rowCurrent, tiltStyle]}>
        <AppText
          variant="label"
          color={isCurrent ? colors.marine : colors.texteSecondaire}
          style={[styles.time, isCurrent && { fontFamily: fonts.extraBold }]}>
          {stop.time}
        </AppText>

        <View style={styles.rail}>
          <View style={[styles.lineHalf, { backgroundColor: lineAbove }]} />
          <View style={[styles.lineHalf, { backgroundColor: lineBelow }]} />
          <View style={styles.nodeCenter}>
            <Node served={served} isCurrent={isCurrent} isLast={isLast} />
          </View>
        </View>

        <AppText
          variant={isCurrent || isLast ? 'bodyBold' : 'body'}
          numberOfLines={1}
          style={[styles.flex, isCurrent && styles.currentName]}>
          {stop.name}
        </AppText>

        {served ? (
          <AppText variant="label" color={colors.succes}>
            Desservi
          </AppText>
        ) : isCurrent ? (
          <View style={styles.etaPill}>
            <AppText variant="label">
              {phase === 'dwell' ? 'À quai' : `Dans ${Math.max(1, Math.ceil(etaMin))} min`}
            </AppText>
          </View>
        ) : isLast ? (
          <AppText variant="caption" color={colors.texteSecondaire}>
            Terminus
          </AppText>
        ) : null}
      </Animated.View>
    </Animated.View>
  );
}

function Node({ served, isCurrent, isLast }: { served: boolean; isCurrent: boolean; isLast: boolean }) {
  const pulse = useSharedValue(0);
  useEffect(() => {
    if (isCurrent) {
      pulse.value = withDelay(
        600,
        withRepeat(withTiming(1, { duration: 1500, easing: Easing.out(Easing.quad) }), -1),
      );
    }
  }, [isCurrent, pulse]);
  const ring = useAnimatedStyle(() => ({
    opacity: 0.6 * (1 - pulse.value),
    transform: [{ scale: 1 + pulse.value * 1.2 }],
  }));

  if (served) {
    return (
      <View style={[styles.node, styles.nodeServed]}>
        <Icon name="check" size={11} color={colors.blanc} bold />
      </View>
    );
  }
  if (isCurrent) {
    return (
      <View style={styles.nodeWrap}>
        <Animated.View style={[styles.node, styles.nodeRing, ring]} />
        <View style={[styles.node, styles.nodeCurrent]} />
      </View>
    );
  }
  if (isLast) return <View style={[styles.node, styles.nodeLast]} />;
  return <View style={styles.nodeFuture} />;
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.fond },
  flex: { flex: 1 },
  content: { paddingHorizontal: spacing(2), paddingBottom: spacing(4), gap: spacing(2) },
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing(1.5) },
  back: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.blanc,
    borderWidth: 1,
    borderColor: colors.bordure,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chips: { flexDirection: 'row', gap: spacing(1), flexWrap: 'wrap' },
  chip: {
    paddingHorizontal: spacing(1.5),
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: colors.blanc,
    borderWidth: 1,
    borderColor: colors.bordure,
  },
  card: {
    backgroundColor: colors.blanc,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.bordure,
    paddingVertical: spacing(1.5),
    paddingHorizontal: spacing(1),
  },
  row: {
    height: ROW_HEIGHT,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing(1.25),
    paddingHorizontal: spacing(1),
    borderRadius: radius.sm,
  },
  rowCurrent: { backgroundColor: colors.alerteFond },
  time: { width: 44 },
  currentName: { fontSize: 16 },
  rail: { width: 22, height: ROW_HEIGHT, alignItems: 'center' },
  lineHalf: { width: 2.5, flex: 1 },
  nodeCenter: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nodeWrap: { width: 20, height: 20, alignItems: 'center', justifyContent: 'center' },
  node: { width: 18, height: 18, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  nodeServed: { backgroundColor: colors.marine },
  nodeCurrent: {
    position: 'absolute',
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: colors.ambre,
    borderWidth: 3,
    borderColor: colors.marine,
  },
  nodeRing: { position: 'absolute', backgroundColor: colors.ambre },
  nodeLast: { backgroundColor: colors.blanc, borderWidth: 3.5, borderColor: colors.marine },
  nodeFuture: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.blanc,
    borderWidth: 2,
    borderColor: colors.bordure,
  },
  etaPill: {
    backgroundColor: colors.ambre,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
});
