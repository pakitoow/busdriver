import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

import { colors, layout, radius, spacing } from '@/constants/theme';

import { springs } from './motion';
import { triggerHaptic } from './pressable-3d';
import { Text } from './text';

type Option<T extends string> = { value: T; label: string; accessibilityLabel?: string };

type SegmentedControlProps<T extends string> = {
  options: Option<T>[];
  value: T | undefined;
  onChange: (value: T) => void;
};

const PADDING = spacing(0.5);
const GAP = spacing(0.5);
const BORDER = 1.5;

/**
 * Row of mutually exclusive choices (fuel level ¼ ½ ¾ Plein).
 * The marine indicator slides from the previous choice to the new one.
 */
export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
}: SegmentedControlProps<T>) {
  const [width, setWidth] = useState(0);
  const segmentWidth =
    width > 0
      ? (width - 2 * BORDER - 2 * PADDING - (options.length - 1) * GAP) / options.length
      : 0;
  const index = options.findIndex((o) => o.value === value);

  const x = useSharedValue(0);
  const visible = useSharedValue(0);

  useEffect(() => {
    if (index < 0 || segmentWidth === 0) return;
    const target = index * (segmentWidth + GAP);
    if (visible.get() === 0) {
      // First choice: appear in place instead of sliding from the left edge.
      x.set(target);
      visible.set(withSpring(1, springs.snappy));
    } else {
      x.set(withSpring(target, springs.snappy));
    }
  }, [index, segmentWidth, x, visible]);

  const indicatorStyle = useAnimatedStyle(() => ({
    opacity: visible.value,
    transform: [{ translateX: x.value }, { scale: 0.9 + 0.1 * visible.value }],
  }));

  return (
    <View
      style={styles.row}
      accessibilityRole="radiogroup"
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      {segmentWidth > 0 && (
        <Animated.View style={[styles.indicator, { width: segmentWidth }, indicatorStyle]} />
      )}
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="radio"
            accessibilityState={{ selected }}
            accessibilityLabel={option.accessibilityLabel ?? option.label}
            onPress={() => {
              if (!selected) triggerHaptic('light');
              onChange(option.value);
            }}
            style={styles.segment}>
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
    padding: PADDING,
    gap: GAP,
    backgroundColor: colors.blanc,
    borderWidth: BORDER,
    borderColor: colors.bordure,
    borderRadius: radius.md,
  },
  indicator: {
    position: 'absolute',
    top: PADDING,
    bottom: PADDING,
    left: PADDING,
    borderRadius: radius.sm,
    backgroundColor: colors.marine,
  },
  segment: {
    flex: 1,
    minHeight: layout.minTouchTarget,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
