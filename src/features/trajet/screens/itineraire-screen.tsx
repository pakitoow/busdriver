import { router } from 'expo-router';
import { useEffect } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { FadeIn, scrollTo, useAnimatedRef } from 'react-native-reanimated';
import { scheduleOnUI } from 'react-native-worklets';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/ui/app-text';
import { Icon } from '@/components/ui/symbol-icon';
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
  const { height: windowHeight } = useWindowDimensions();

  const current = trip.phase === 'done' ? LAST_STOP_INDEX + 1 : trip.nextStopIndex;

  // Amène l'arrêt en cours au milieu de l'écran s'il est trop bas (n'agit pas sinon).
  useEffect(() => {
    const target = Math.max(0, LIST_TOP + current * ROW_HEIGHT - windowHeight * 0.45);
    if (target === 0) return;
    const id = setTimeout(() => {
      scheduleOnUI(() => {
        scrollTo(scrollRef, 0, target, true);
      });
    }, 300);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <View style={styles.container}>
      <Animated.ScrollView
        ref={scrollRef}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.content, { paddingTop: insets.top + spacing(2) }]}>
        <Animated.View entering={FadeIn.duration(250)} style={styles.header}>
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

        <Animated.View entering={FadeIn.duration(250)} style={styles.chips}>
          {[
            `${STOPS.length} arrêts`,
            `${SCHEDULED_DURATION_MIN} min`,
            `Bus n° ${LINE.busNumber}`,
          ].map((label) => (
            <View key={label} style={styles.chip}>
              <AppText variant="label">{label}</AppText>
            </View>
          ))}
        </Animated.View>

        <Animated.View entering={FadeIn.duration(250)} style={[styles.card, shadows.sm]}>
          {STOPS.map((stop, i) => (
            <StopRow
              key={stop.id}
              stop={stop}
              index={i}
              current={current}
              phase={trip.phase}
              etaMin={trip.etaMin}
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
};

function StopRow({ stop, index, current, phase, etaMin }: StopRowProps) {
  const served = index < current;
  const isCurrent = index === current;
  const isLast = index === LAST_STOP_INDEX;
  const isFirst = index === 0;

  const lineAbove = isFirst ? 'transparent' : index <= current ? colors.marine : colors.bordure;
  const lineBelow = isLast ? 'transparent' : index < current ? colors.marine : colors.bordure;

  return (
    <View>
      <View style={[styles.row, isCurrent && styles.rowCurrent]}>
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
      </View>
    </View>
  );
}

function Node({
  served,
  isCurrent,
  isLast,
}: {
  served: boolean;
  isCurrent: boolean;
  isLast: boolean;
}) {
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
