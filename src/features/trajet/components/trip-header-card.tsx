import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  FlipInEasyX,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import { AppText } from '@/components/ui/app-text';
import { shadows } from '@/components/ui/shadows';
import { colors, radius, spacing } from '@/constants/theme';

import { LINE } from '../data/line-7';

type TripHeaderCardProps = {
  elapsedMin: number;
  gpsLive: boolean;
};

export function TripHeaderCard({ elapsedMin, gpsLive }: TripHeaderCardProps) {
  return (
    <Animated.View entering={FlipInEasyX.delay(200).duration(700)} style={[styles.card, shadows.md]}>
      <View style={[styles.lineBadge, shadows.amber]}>
        <AppText variant="title" style={styles.lineNumber}>
          {LINE.number}
        </AppText>
      </View>

      <View style={styles.middle}>
        <AppText variant="bodyBold" numberOfLines={1}>
          Vers {LINE.destination}
        </AppText>
        <View style={styles.statusRow}>
          <LiveDot active={gpsLive} />
          <AppText variant="label" color={colors.succes}>
            En service · {gpsLive ? 'GPS actif' : 'GPS en pause'}
          </AppText>
        </View>
      </View>

      <View style={styles.right}>
        <AppText variant="heading">{Math.max(0, Math.floor(elapsedMin))} min</AppText>
        <AppText variant="caption" color={colors.texteSecondaire}>
          écoulées
        </AppText>
      </View>
    </Animated.View>
  );
}

/** Pastille verte qui « émet » : signale que la position est partagée en direct. */
function LiveDot({ active }: { active: boolean }) {
  const pulse = useSharedValue(0);
  useEffect(() => {
    pulse.value = withRepeat(withTiming(1, { duration: 1400, easing: Easing.out(Easing.quad) }), -1);
  }, [pulse]);
  const ring = useAnimatedStyle(() => ({
    opacity: active ? 0.6 * (1 - pulse.value) : 0,
    transform: [{ scale: 1 + pulse.value * 1.8 }],
  }));
  return (
    <View style={styles.dotWrap}>
      <Animated.View style={[styles.dot, styles.dotRing, ring]} />
      <View style={[styles.dot, !active && { backgroundColor: colors.texteSecondaire }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing(1.5),
    backgroundColor: colors.blanc,
    borderRadius: radius.lg,
    padding: spacing(1.5),
    paddingRight: spacing(2),
  },
  lineBadge: {
    width: 44,
    height: 44,
    borderRadius: radius.sm,
    backgroundColor: colors.ambre,
    alignItems: 'center',
    justifyContent: 'center',
  },
  lineNumber: { fontSize: 22 },
  middle: { flex: 1, gap: 2 },
  statusRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  right: { alignItems: 'flex-end' },
  dotWrap: { width: 8, height: 8 },
  dot: {
    position: 'absolute',
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.succes,
  },
  dotRing: { backgroundColor: colors.succes },
});
