import { StyleSheet, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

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
    <Animated.View entering={FadeIn.duration(250)} style={[styles.card, shadows.md]}>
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
          <View style={[styles.dot, !gpsLive && { backgroundColor: colors.texteSecondaire }]} />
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
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.succes,
  },
});
