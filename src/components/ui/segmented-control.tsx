import { Pressable, StyleSheet, View } from 'react-native';

import { colors, layout, radius, spacing } from '@/constants/theme';

import { Text } from './text';

type Option<T extends string> = { value: T; label: string; accessibilityLabel?: string };

type SegmentedControlProps<T extends string> = {
  options: Option<T>[];
  value: T | undefined;
  onChange: (value: T) => void;
};

/** Row of mutually exclusive choices (fuel level ¼ ½ ¾ Plein). */
export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
}: SegmentedControlProps<T>) {
  return (
    <View style={styles.row} accessibilityRole="radiogroup">
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="radio"
            accessibilityState={{ selected }}
            accessibilityLabel={option.accessibilityLabel ?? option.label}
            onPress={() => onChange(option.value)}
            style={[styles.segment, selected && styles.selected]}>
            <Text variant="label" color={selected ? 'blanc' : 'marine'}>
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    padding: spacing(0.5),
    gap: spacing(0.5),
    backgroundColor: colors.blanc,
    borderWidth: 1.5,
    borderColor: colors.bordure,
    borderRadius: radius.md,
  },
  segment: {
    flex: 1,
    minHeight: layout.minTouchTarget,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  selected: { backgroundColor: colors.marine },
});
