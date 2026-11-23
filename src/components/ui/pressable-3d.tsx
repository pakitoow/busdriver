import * as Haptics from 'expo-haptics';
import type { ReactNode } from 'react';
import { Platform, Pressable, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

type Pressable3DProps = Omit<PressableProps, 'style' | 'children'> & {
  style?: StyleProp<ViewStyle>;
  /** Style du conteneur extérieur (flex, marges…). */
  containerStyle?: StyleProp<ViewStyle>;
  children?: ReactNode;
  /** Intensité de l'inclinaison 3D à l'appui (en degrés). */
  tilt?: number;
  haptic?: 'light' | 'medium' | 'success' | 'none';
};

const SPRING = { damping: 14, stiffness: 320, mass: 0.6 };

/**
 * Bouton avec retour tactile 3D : il s'enfonce et bascule légèrement vers l'arrière
 * à l'appui, puis rebondit au relâchement.
 */
export function Pressable3D({
  style,
  containerStyle,
  children,
  tilt = 10,
  haptic = 'light',
  onPressIn,
  onPressOut,
  onPress,
  disabled,
  ...rest
}: Pressable3DProps) {
  const pressed = useSharedValue(0);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [
      { perspective: 600 },
      { rotateX: `${pressed.value * tilt}deg` },
      { scale: 1 - pressed.value * 0.04 },
      { translateY: pressed.value * 2 },
    ],
  }));

  return (
    <Pressable
      {...rest}
      style={containerStyle}
      disabled={disabled}
      onPressIn={(e) => {
        pressed.value = withSpring(1, SPRING);
        onPressIn?.(e);
      }}
      onPressOut={(e) => {
        pressed.value = withSpring(0, SPRING);
        onPressOut?.(e);
      }}
      onPress={(e) => {
        triggerHaptic(haptic);
        onPress?.(e);
      }}>
      <Animated.View style={[style, animatedStyle, disabled && { opacity: 0.5 }]}>
        {children}
      </Animated.View>
    </Pressable>
  );
}

export function triggerHaptic(kind: Pressable3DProps['haptic']) {
  if (Platform.OS === 'web' || kind === 'none') return;
  if (kind === 'success') {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  } else {
    Haptics.impactAsync(
      kind === 'medium' ? Haptics.ImpactFeedbackStyle.Medium : Haptics.ImpactFeedbackStyle.Light,
    );
  }
}
