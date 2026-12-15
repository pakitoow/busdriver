import { StyleSheet, View } from 'react-native';

import { Text } from '@/components/ui';
import { PressableScale } from '@/components/ui/pressable-scale';
import { colors, radius, spacing } from '@/constants/theme';
import { addDays, formatLongDate, formatShortDay, toDayKey } from '@/utils/format';

type WeekStripProps = {
  monday: Date;
  selected: string;
  /** Day keys that have at least one service (dot under the date). */
  busyDays: Set<string>;
  onSelect: (dayKey: string) => void;
};

/** Lun 2 · Mar 3 · … · Dim 8 (Planning, maquette p.5). */
export function WeekStrip({ monday, selected, busyDays, onSelect }: WeekStripProps) {
  const days = Array.from({ length: 7 }, (_, i) => addDays(monday, i));

  return (
    <View style={styles.row} accessibilityRole="tablist">
      {days.map((day) => {
        const key = toDayKey(day);
        const isSelected = key === selected;
        const busy = busyDays.has(key);
        return (
          <PressableScale
            key={key}
            haptic="light"
            scaleTo={0.92}
            containerStyle={styles.cell}
            accessibilityRole="tab"
            accessibilityState={{ selected: isSelected }}
            accessibilityLabel={`${formatLongDate(day)}${busy ? ', services prévus' : ', repos'}`}
            onPress={() => onSelect(key)}
            style={[styles.day, isSelected && styles.daySelected]}>
            <Text variant="small" color={isSelected ? 'blanc' : 'texteSecondaire'}>
              {formatShortDay(day).replace('.', '')}
            </Text>
            <Text variant="figure" color={isSelected ? 'blanc' : 'marine'}>
              {day.getDate()}
            </Text>
            <View
              style={[
                styles.dot,
                busy && { backgroundColor: isSelected ? colors.ambre : colors.marine },
              ]}
            />
          </PressableScale>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: spacing(0.75) },
  cell: { flex: 1 },
  day: {
    alignItems: 'center',
    gap: spacing(0.25),
    paddingVertical: spacing(1),
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.bordure,
    backgroundColor: colors.blanc,
  },
  daySelected: { backgroundColor: colors.marine, borderColor: colors.marine },
  dot: { width: 6, height: 6, borderRadius: radius.full, backgroundColor: 'transparent' },
});
