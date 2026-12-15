import {
  createContext,
  use,
  useState,
  type ComponentRef,
  type PropsWithChildren,
  type RefObject,
} from 'react';
import type { View } from 'react-native';
import { useSharedValue, withTiming, type SharedValue } from 'react-native-reanimated';

type BlurTarget = RefObject<ComponentRef<typeof View> | null>;

type TabBarContextValue = {
  /** Measured height of the floating tab bar (0 until laid out). */
  height: number;
  setHeight: (height: number) => void;
  /** 0 = visible, 1 = slid away (animated). */
  hidden: SharedValue<number>;
  /** Where `hidden` is heading, so a scroll only triggers one animation. */
  hiddenTarget: SharedValue<number>;
  /** Content of the focused screen, blurred behind the glass bar. */
  blurTarget: BlurTarget | null;
  setBlurTarget: (target: BlurTarget | null) => void;
};

const TabBarContext = createContext<TabBarContextValue | null>(null);

const SLIDE = { duration: 220 };

/** Shared state between the floating tab bar and the tab screens. */
export function TabBarProvider({ children }: PropsWithChildren) {
  const [height, setHeight] = useState(0);
  const [blurTarget, setBlurTarget] = useState<BlurTarget | null>(null);
  const hidden = useSharedValue(0);
  const hiddenTarget = useSharedValue(0);

  return (
    <TabBarContext value={{ height, setHeight, hidden, hiddenTarget, blurTarget, setBlurTarget }}>
      {children}
    </TabBarContext>
  );
}

/** Null outside the tabs (pushed full-screen flows have no tab bar). */
export function useTabBar() {
  return use(TabBarContext);
}

/**
 * Slide the bar in (false) or out (true). Callable from JS or a worklet.
 * Takes the shared values only: worklets must not capture the whole context.
 */
export function setTabBarHidden(
  bar: Pick<TabBarContextValue, 'hidden' | 'hiddenTarget'> | null | undefined,
  hide: boolean
) {
  'worklet';
  if (!bar) return;
  const target = hide ? 1 : 0;
  if (bar.hiddenTarget.get() === target) return;
  bar.hiddenTarget.set(target);
  bar.hidden.set(withTiming(target, SLIDE));
}

/**
 * Worklet to call from a scroll handler: hides the bar while scrolling down,
 * brings it back as soon as the user scrolls up or reaches the top.
 */
export function useHideTabBarOnScroll() {
  const ctx = useTabBar();
  const bar = ctx ? { hidden: ctx.hidden, hiddenTarget: ctx.hiddenTarget } : null;
  const lastY = useSharedValue(0);

  return (y: number) => {
    'worklet';
    if (!bar) return;
    const dy = y - lastY.get();
    lastY.set(y);
    if (y <= 8) setTabBarHidden(bar, false);
    else if (dy > 6) setTabBarHidden(bar, true);
    else if (dy < -6) setTabBarHidden(bar, false);
  };
}
