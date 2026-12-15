import type { Tabs } from 'expo-router';
import { useEffect, type ComponentProps, type ReactNode } from 'react';
import { Keyboard, Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  ZoomIn,
  ZoomOut,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Text } from '@/components/ui';
import { HeaderBlur } from '@/components/ui/header-blur';
import { springs } from '@/components/ui/motion';
import { triggerHaptic } from '@/components/ui/pressable-3d';
import { colors, fonts, radius, spacing } from '@/constants/theme';

import { setTabBarHidden, useTabBar } from './tab-bar-context';

type TabBarProps = Parameters<NonNullable<ComponentProps<typeof Tabs>['tabBar']>>[0];

/**
 * Custom bottom bar matching the mockups: amber pill behind the active icon,
 * bold active label, red count badge (set `tabBarBadge` in the screen options).
 * The pill grows in with a spring, the active icon lifts slightly and the badge pops.
 *
 * The bar floats over the screens in frosted glass (content scrolls under it)
 * and slides away while scrolling down. On Trajet it stays solid and in place
 * so it never covers the map's bottom sheet.
 */
export function TabBar({ state, descriptors, emitter, navigateToTab }: TabBarProps) {
  const insets = useSafeAreaInsets();
  const tabBar = useTabBar();
  const floating = state.routes[state.index]?.name !== 'trajet';

  // Each tab change brings the bar back.
  useEffect(() => {
    setTabBarHidden(tabBar, false);
  }, [state.index, tabBar]);

  // The keyboard pushes the bar away (it would sit on top of text fields).
  useEffect(() => {
    const show = Keyboard.addListener('keyboardDidShow', () => setTabBarHidden(tabBar, true));
    const hide = Keyboard.addListener('keyboardDidHide', () => setTabBarHidden(tabBar, false));
    return () => {
      show.remove();
      hide.remove();
    };
  }, [tabBar]);

  const hidden = tabBar?.hidden;
  const height = tabBar?.height ?? 0;
  // Computed on the JS side: worklets can't call plain functions such as spacing().
  const slideDistance = height + spacing(1);
  const slideStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: (hidden?.value ?? 0) * slideDistance }],
  }));

  return (
    <Animated.View
      onLayout={(e) => tabBar?.setHeight(e.nativeEvent.layout.height)}
      style={[
        styles.bar,
        floating && styles.floating,
        { paddingBottom: Math.max(insets.bottom, spacing(1.5)) },
        floating && slideStyle,
      ]}>
      {floating ? (
        <HeaderBlur target={tabBar?.blurTarget ?? null} veil={`${colors.blanc}B3`} />
      ) : (
        <View style={[StyleSheet.absoluteFill, styles.solid]} />
      )}
      {state.routes.map((route, index) => {
        const { options } = descriptors[route.key];
        const focused = state.index === index;
        const label = options.title ?? route.name;
        const color = focused ? colors.marine : colors.texteSecondaire;
        const badge = options.tabBarBadge;

        const onPress = () => {
          const event = emitter.emit({
            type: 'tabPress',
            target: route.key,
            canPreventDefault: true,
          });
          if (!focused && !event.defaultPrevented) {
            triggerHaptic('light');
            navigateToTab(route.key);
          }
        };

        return (
          <Pressable
            key={route.key}
            accessibilityRole="tab"
            accessibilityState={{ selected: focused }}
            accessibilityLabel={options.tabBarAccessibilityLabel ?? label}
            onPress={onPress}
            style={styles.item}>
            <TabIcon focused={focused} badge={badge}>
              {options.tabBarIcon?.({ focused, color, size: 24 })}
            </TabIcon>
            <Text
              variant="small"
              style={{ color, fontFamily: focused ? fonts.extraBold : fonts.medium }}>
              {label}
            </Text>
          </Pressable>
        );
      })}
    </Animated.View>
  );
}

function TabIcon({
  focused,
  badge,
  children,
}: {
  focused: boolean;
  badge: string | number | undefined;
  children: ReactNode;
}) {
  const progress = useSharedValue(focused ? 1 : 0);

  useEffect(() => {
    progress.set(withSpring(focused ? 1 : 0, springs.gentle));
  }, [focused, progress]);

  const pillStyle = useAnimatedStyle(() => ({
    opacity: progress.value,
    transform: [{ scaleX: interpolate(progress.value, [0, 1], [0.4, 1]) }],
  }));
  const iconStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: interpolate(progress.value, [0, 1], [0, -1.5]) }],
  }));

  return (
    <View style={styles.iconPill}>
      <Animated.View style={[StyleSheet.absoluteFill, styles.pillBackground, pillStyle]} />
      <Animated.View style={iconStyle}>{children}</Animated.View>
      {badge !== undefined && (
        <Animated.View
          key={String(badge)}
          entering={ZoomIn.springify().damping(12)}
          exiting={ZoomOut.duration(120)}
          style={styles.badge}>
          <Text variant="caption" color="blanc" style={styles.badgeText}>
            {String(badge)}
          </Text>
        </Animated.View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    overflow: 'hidden',
    borderTopWidth: 1,
    borderTopColor: colors.bordure,
    paddingTop: spacing(1),
  },
  floating: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  solid: { backgroundColor: colors.blanc },
  item: { flex: 1, alignItems: 'center', gap: spacing(0.5) },
  iconPill: {
    width: 64,
    height: 36,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pillBackground: { borderRadius: radius.full, backgroundColor: colors.ambreFond },
  badge: {
    position: 'absolute',
    top: -4,
    right: 10,
    minWidth: 20,
    height: 20,
    paddingHorizontal: 5,
    borderRadius: radius.full,
    backgroundColor: colors.danger,
    borderWidth: 2,
    borderColor: colors.blanc,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: { fontSize: 10, lineHeight: 12, letterSpacing: 0 },
});
