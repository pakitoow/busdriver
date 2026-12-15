/**
 * Motion tokens: one place for every duration, spring and entering animation,
 * so the whole app moves the same way. Reanimated layout animations follow the
 * system "Reduce motion" setting by default.
 */
import { Easing, FadeIn, FadeInDown, FadeOut, LinearTransition } from 'react-native-reanimated';

export const durations = { fast: 150, base: 250, slow: 380 } as const;

/** Snappy, no overshoot: press feedback, indicators. */
export const springs = {
  snappy: { damping: 20, stiffness: 300, mass: 0.6 },
  gentle: { damping: 18, stiffness: 180, mass: 0.8 },
} as const;

export const easeOut = Easing.out(Easing.cubic);

const STAGGER_MS = 55;
const MAX_STAGGERED = 6;

/** Content block sliding up into place, staggered by its position. */
export function enterUp(index = 0) {
  return FadeInDown.duration(durations.slow)
    .delay(Math.min(index, MAX_STAGGERED) * STAGGER_MS)
    .easing(easeOut)
    .withInitialValues({ transform: [{ translateY: 14 }] });
}

export const enterFade = FadeIn.duration(durations.base);
export const exitFade = FadeOut.duration(durations.fast);

/** Siblings glide to their new place when an item appears or disappears. */
export const layoutGlide = LinearTransition.duration(durations.base).easing(easeOut);
