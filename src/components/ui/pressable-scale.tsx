import type { ReactNode } from 'react';
import { Pressable, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

import { springs } from './motion';
import { triggerHaptic } from './pressable-3d';

type PressableScaleProps = Omit<PressableProps, 'style' | 'children'> & {
  /** Style of the visual element that shrinks (background, border, padding…). */
  style?: StyleProp<ViewStyle>;
  /** Style of the outer touch area (flex, margins, width). */
  containerStyle?: StyleProp<ViewStyle>;
  children?: ReactNode;
  /** Scale while pressed (default 0.97). */
  scaleTo?: number;
  haptic?: 'light' | 'medium' | 'none';
};

/**
 * Pressable that shrinks slightly under the finger and springs back.
 * Use it for every tappable card, tile or button so taps feel alive.
 */
export function PressableScale({
  style,
  containerStyle,
  children,
  scaleTo = 0.97,
  haptic = 'none',
  onPressIn,
  onPressOut,
  onPress,
  ...rest
}: PressableScaleProps) {
  const scale = useSharedValue(1);
  const animatedStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  return (
    <Pressable
      {...rest}
      style={containerStyle}
      onPressIn={(e) => {
        scale.set(withSpring(scaleTo, springs.snappy));
        onPressIn?.(e);
      }}
      onPressOut={(e) => {
        scale.set(withSpring(1, springs.snappy));
        onPressOut?.(e);
      }}
      onPress={
        onPress &&
        ((e) => {
          triggerHaptic(haptic);
          onPress(e);
        })
      }>
      <Animated.View style={[style, animatedStyle]}>{children}</Animated.View>
    </Pressable>
  );
}
