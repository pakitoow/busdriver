import { StyleSheet, View } from 'react-native';

import { colors, radius } from '@/constants/theme';

/** Thin amber progress bar. `value` between 0 and 1. */
export function ProgressBar({ value }: { value: number }) {
  const clamped = Math.min(1, Math.max(0, value));
  return (
    <View
      style={styles.track}
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: Math.round(clamped * 100) }}>
      <View style={[styles.fill, { width: `${clamped * 100}%` }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  track: { height: 8, borderRadius: radius.full, backgroundColor: colors.bordure },
  fill: { height: '100%', borderRadius: radius.full, backgroundColor: colors.ambre },
});
