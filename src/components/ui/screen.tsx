import {
  Children,
  isValidElement,
  useCallback,
  useRef,
  useState,
  type ComponentRef,
  type PropsWithChildren,
  type ReactNode,
} from 'react';
import { RefreshControl, StyleSheet, View, type ViewStyle } from 'react-native';
import Animated, {
  Extrapolation,
  interpolate,
  useAnimatedReaction,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
} from 'react-native-reanimated';
import { BlurTargetView } from 'expo-blur';
import { useFocusEffect } from 'expo-router';
import { SafeAreaView, useSafeAreaInsets, type Edge } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import {
  setTabBarHidden,
  useHideTabBarOnScroll,
  useTabBar,
} from '@/components/navigation/tab-bar-context';
import { colors, layout, spacing } from '@/constants/theme';

import { HeaderBlur } from './header-blur';
import { enterUp, exitFade, layoutGlide } from './motion';
import { BackButton, ScreenHeader } from './screen-header';
import { Text } from './text';

type ScreenProps = PropsWithChildren<{
  /** Scrollable content (default true). Set false for maps / chat. */
  scroll?: boolean;
  /** Pinned under the content, e.g. the main action button. */
  footer?: ReactNode;
  /** Tab screens already have the tab bar handling the bottom inset. */
  edges?: Edge[];
  background?: 'fond' | 'blanc' | 'marine';
  contentStyle?: ViewStyle;
  /** Pull-to-refresh (scrollable screens only). */
  onRefresh?: () => void;
  refreshing?: boolean;

  /** Large title that collapses into a compact top bar when the content scrolls. */
  title?: string;
  subtitle?: string;
  /** Round back button (pushed screens). Stays reachable in the compact bar. */
  showBack?: boolean;
  /** Buttons on the right of the large title. */
  headerRight?: ReactNode;
  /** Custom large header (replaces title/subtitle), e.g. the Accueil greeting. */
  header?: ReactNode;
  /** Text of the compact bar (defaults to `title`). */
  compactTitle?: string;

  /** Each content block slides in on mount, staggered (default true). */
  animateIn?: boolean;
}>;

const COMPACT_BAR_HEIGHT = 56;

/** Scroll distance over which the frosted glass fades in. */
const BLUR_FADE_DISTANCE = 24;

/**
 * Base wrapper for every screen: background, safe area, 20 px side margins,
 * plus the header motion: as soon as the content scrolls, a frosted-glass bar
 * (status bar included) fades in and blurs what passes under it; the large
 * title fades and lags behind the scroll (parallax), stretches a little on
 * pull-down, and the compact title appears once the large one has gone.
 */
export function Screen({
  children,
  scroll = true,
  footer,
  edges = ['top', 'bottom'],
  background = 'fond',
  contentStyle,
  onRefresh,
  refreshing = false,
  title,
  subtitle,
  showBack,
  headerRight,
  header,
  compactTitle = title,
  animateIn = true,
}: ScreenProps) {
  const scrollY = useSharedValue(0);
  const headerHeight = useSharedValue(0);
  const blurTarget = useRef<ComponentRef<typeof View>>(null);
  const insets = useSafeAreaInsets();
  // Scrolling screens draw under the status bar so the glass covers it too.
  const topInset = scroll && edges.includes('top') ? insets.top : 0;
  const safeEdges = topInset > 0 ? edges.filter((edge) => edge !== 'top') : edges;
  const [compactVisible, setCompactVisible] = useState(false);

  // Inside the tabs: the floating glass bar blurs this screen and hides on scroll.
  const tabBar = useTabBar();
  const tabBarSpace = tabBar?.height ?? 0;
  const hideTabBarOnScroll = useHideTabBarOnScroll();
  useFocusEffect(
    useCallback(() => {
      if (!tabBar || !scroll) return;
      tabBar.setBlurTarget(blurTarget);
      setTabBarHidden(tabBar, false);
    }, [tabBar, scroll])
  );

  const onScroll = useAnimatedScrollHandler((e) => {
    scrollY.value = e.contentOffset.y;
    hideTabBarOnScroll(e.contentOffset.y);
  });

  // Only the compact bar's touchability lives in React state, flipped once per crossing.
  useAnimatedReaction(
    () => headerHeight.value > 0 && scrollY.value > headerHeight.value * 0.6,
    (visible, previous) => {
      if (visible !== previous) scheduleOnRN(setCompactVisible, visible);
    }
  );

  const largeHeaderStyle = useAnimatedStyle(() => {
    const h = Math.max(headerHeight.value, 1);
    const y = scrollY.value;
    return {
      opacity: interpolate(y, [0, h * 0.8], [1, 0], Extrapolation.CLAMP),
      transform: [
        { translateY: y > 0 ? y * 0.35 : 0 },
        { scale: interpolate(y, [-120, 0, h], [1.06, 1, 0.95], Extrapolation.CLAMP) },
      ],
    };
  });

  const glassStyle = useAnimatedStyle(() => ({
    opacity: interpolate(scrollY.value, [0, BLUR_FADE_DISTANCE], [0, 1], Extrapolation.CLAMP),
  }));

  const compactStyle = useAnimatedStyle(() => {
    const h = Math.max(headerHeight.value, 1);
    const p = interpolate(scrollY.value, [h * 0.55, h * 0.95], [0, 1], Extrapolation.CLAMP);
    return { opacity: p, transform: [{ translateY: (1 - p) * -8 }] };
  });

  const largeHeader =
    header ??
    (title ? (
      <ScreenHeader title={title} subtitle={subtitle} showBack={showBack} right={headerRight} />
    ) : null);

  const blocks = animateIn
    ? Children.toArray(children).map((child, index) => (
        <Animated.View
          key={isValidElement(child) && child.key != null ? child.key : index}
          entering={enterUp(index + 1)}
          exiting={exitFade}
          layout={layoutGlide}
          style={styles.block}>
          {child}
        </Animated.View>
      ))
    : children;

  const headerBlock = largeHeader && (
    <Animated.View entering={enterUp(0)}>
      <Animated.View
        style={[styles.largeHeader, largeHeaderStyle]}
        onLayout={(e) => {
          headerHeight.set(e.nativeEvent.layout.height);
        }}>
        {largeHeader}
      </Animated.View>
    </Animated.View>
  );

  return (
    <SafeAreaView edges={safeEdges} style={[styles.root, { backgroundColor: colors[background] }]}>
      <View style={styles.fill}>
        {scroll ? (
          <BlurTargetView ref={blurTarget} style={styles.fill}>
            <Animated.ScrollView
              onScroll={onScroll}
              scrollEventThrottle={16}
              contentContainerStyle={[
                styles.content,
                {
                  paddingTop: styles.content.paddingVertical + topInset,
                  paddingBottom: styles.content.paddingVertical + tabBarSpace,
                },
                contentStyle,
              ]}
              scrollIndicatorInsets={{ top: topInset }}
              keyboardShouldPersistTaps="handled"
              refreshControl={
                onRefresh ? (
                  <RefreshControl
                    refreshing={refreshing}
                    onRefresh={onRefresh}
                    tintColor={colors.marine}
                    colors={[colors.marine]}
                    progressViewOffset={topInset}
                  />
                ) : undefined
              }>
              {headerBlock}
              {blocks}
            </Animated.ScrollView>
          </BlurTargetView>
        ) : (
          <View style={[styles.content, styles.fill, contentStyle]}>
            {largeHeader}
            {children}
          </View>
        )}

        {scroll && (
          <View
            style={[
              styles.topBar,
              { height: topInset + COMPACT_BAR_HEIGHT, paddingTop: topInset },
              { pointerEvents: compactVisible ? 'box-none' : 'none' },
            ]}>
            <Animated.View style={[styles.glass, glassStyle]}>
              <HeaderBlur target={blurTarget} tint={background === 'marine' ? 'dark' : 'light'} />
            </Animated.View>
            {largeHeader && compactTitle && (
              <Animated.View
                style={[styles.compactBar, compactStyle]}
                accessibilityElementsHidden={!compactVisible}
                importantForAccessibility={compactVisible ? 'auto' : 'no-hide-descendants'}>
                {showBack && <BackButton size="sm" />}
                <Text variant="label" numberOfLines={1} style={styles.compactTitle}>
                  {compactTitle}
                </Text>
              </Animated.View>
            )}
          </View>
        )}
      </View>

      {footer && (
        <Animated.View entering={enterUp(3)} style={styles.footer}>
          {footer}
        </Animated.View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  fill: { flex: 1 },
  content: {
    paddingHorizontal: layout.screenPadding,
    paddingVertical: spacing(2),
    gap: spacing(2),
  },
  block: { gap: spacing(2) },
  largeHeader: { transformOrigin: 'left center' },
  topBar: { position: 'absolute', top: 0, left: 0, right: 0 },
  glass: {
    ...StyleSheet.absoluteFill,
    overflow: 'hidden',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.bordure,
  },
  compactBar: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing(1.5),
    paddingHorizontal: layout.screenPadding,
  },
  compactTitle: { flex: 1 },
  footer: {
    paddingHorizontal: layout.screenPadding,
    paddingTop: spacing(1),
    paddingBottom: spacing(2),
    gap: spacing(1.5),
  },
});
