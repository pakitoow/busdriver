import { useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { shadows } from '@/components/ui/shadows';
import { colors, radius, spacing } from '@/constants/theme';

const TIMING = { duration: 250, easing: Easing.out(Easing.quad) };

type SwipeSheetProps = {
  /** Contenu toujours visible (panneau replié). */
  peek: ReactNode;
  /** Contenu révélé en glissant vers le haut. */
  children: ReactNode;
  /** Hauteur visible du panneau replié. */
  onPeekHeight?: (height: number) => void;
  onExpandedChange?: (expanded: boolean) => void;
};

/**
 * Panneau ancré en bas de l'écran, en pur JS (Reanimated + Gesture Handler),
 * donc compatible Expo Go :
 * - replié : seul `peek` est visible ;
 * - glisser vers le haut (ou toucher la poignée) : révèle `children` ;
 * - glisser vers le bas : replie.
 */
export function SwipeSheet({ peek, children, onPeekHeight, onExpandedChange }: SwipeSheetProps) {
  const [peekHeight, setPeekHeight] = useState(0);
  const [bodyHeight, setBodyHeight] = useState(0);

  // Décalage vertical : 0 = déplié, `hidden` = replié.
  const offset = useSharedValue(0);
  const hidden = useSharedValue(0);
  const expanded = useSharedValue(false);
  const start = useSharedValue(0);

  const measured = peekHeight > 0 && bodyHeight > 0;

  const setHidden = (h: number) => {
    // Au premier calcul (ou si le contenu change), on reste dans l'état courant.
    hidden.value = h;
    offset.value = expanded.value ? 0 : h;
  };

  const notify = (value: boolean) => onExpandedChange?.(value);

  const snap = (open: boolean) => {
    'worklet';
    offset.value = withTiming(open ? 0 : hidden.value, TIMING);
    if (expanded.value !== open) {
      expanded.value = open;
      scheduleOnRN(notify, open);
    }
  };

  /** Version JS (appui sur la poignée). */
  const toggle = () => {
    const open = !expanded.value;
    expanded.value = open;
    offset.value = withTiming(open ? 0 : hidden.value, TIMING);
    notify(open);
  };

  const pan = Gesture.Pan()
    .activeOffsetY([-8, 8])
    .onStart(() => {
      start.value = offset.value;
    })
    .onUpdate((e) => {
      offset.value = Math.min(hidden.value, Math.max(0, start.value + e.translationY));
    })
    .onEnd((e) => {
      if (Math.abs(e.velocityY) > 400) {
        snap(e.velocityY < 0);
      } else {
        snap(offset.value < hidden.value / 2);
      }
    });

  const sheetStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: offset.value }],
  }));

  const onPeekLayout = (e: LayoutChangeEvent) => {
    const h = e.nativeEvent.layout.height;
    setPeekHeight(h);
    onPeekHeight?.(h);
    if (bodyHeight > 0) setHidden(bodyHeight);
  };

  const onBodyLayout = (e: LayoutChangeEvent) => {
    const h = e.nativeEvent.layout.height;
    setBodyHeight(h);
    setHidden(h);
  };

  return (
    <GestureDetector gesture={pan}>
      <Animated.View style={[styles.sheet, shadows.lg, sheetStyle, !measured && styles.measuring]}>
        <View onLayout={onPeekLayout}>
          <Pressable
            onPress={toggle}
            hitSlop={12}
            style={styles.handleArea}
            accessibilityRole="button"
            accessibilityLabel="Afficher ou masquer les détails">
            <View style={styles.handle} />
          </Pressable>
          {peek}
        </View>
        <View onLayout={onBodyLayout}>{children}</View>
      </Animated.View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  sheet: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: colors.blanc,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
  },
  // Avant la première mesure, on évite d'afficher le panneau déplié une frame.
  measuring: { opacity: 0 },
  handleArea: {
    alignItems: 'center',
    paddingTop: spacing(1),
    paddingBottom: spacing(1),
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.bordure,
  },
});
