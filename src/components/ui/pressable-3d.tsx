import * as Haptics from 'expo-haptics';
import type { ReactNode } from 'react';
import {
  Platform,
  Pressable,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

type Pressable3DProps = Omit<PressableProps, 'style' | 'children'> & {
  style?: StyleProp<ViewStyle>;
  /** Style du conteneur extérieur (flex, marges…). */
  containerStyle?: StyleProp<ViewStyle>;
  children?: ReactNode;
  /** @deprecated Conservé pour compatibilité, n'a plus d'effet. */
  tilt?: number;
  haptic?: 'light' | 'medium' | 'success' | 'none';
};

const TIMING = { duration: 120 };

/**
 * Bouton avec un retour tactile sobre : légère réduction d'échelle à l'appui.
 */
export function Pressable3D({
  style,
  containerStyle,
  children,
  tilt: _tilt,
  haptic = 'light',
  onPressIn,
  onPressOut,
  onPress,
  disabled,
  ...rest
}: Pressable3DProps) {
  const pressed = useSharedValue(0);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: 1 - pressed.value * 0.1,
    transform: [{ scale: 1 - pressed.value * 0.03 }],
  }));

  return (
    <Pressable
      {...rest}
      style={containerStyle}
      disabled={disabled}
      onPressIn={(e) => {
        pressed.value = withTiming(1, TIMING);
        onPressIn?.(e);
      }}
      onPressOut={(e) => {
        pressed.value = withTiming(0, TIMING);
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

/**
 * Vibration courte. Le retour haptique est un bonus : s'il n'est pas disponible
 * (module natif absent du build, appareil sans vibreur…), on l'ignore sans erreur.
 */
export function triggerHaptic(kind: Pressable3DProps['haptic']) {
  if (Platform.OS === 'web' || kind === 'none') return;
  try {
    const result =
      kind === 'success'
        ? Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
        : Haptics.impactAsync(
            kind === 'medium'
              ? Haptics.ImpactFeedbackStyle.Medium
              : Haptics.ImpactFeedbackStyle.Light
          );
    result.catch(() => {});
  } catch {
    // Module natif indisponible : pas de vibration.
  }
}
