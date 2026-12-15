import type { Tabs } from 'expo-router';
import { useEffect, type ComponentProps, type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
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
import { springs } from '@/components/ui/motion';
import { triggerHaptic } from '@/components/ui/pressable-3d';
import { colors, fonts, radius, spacing } from '@/constants/theme';

type TabBarProps = Parameters<NonNullable<ComponentProps<typeof Tabs>['tabBar']>>[0];

/**
 * Custom bottom bar matching the mockups: amber pill behind the active icon,
 * bold active label, red count badge (set `tabBarBadge` in the screen options).
 * The pill grows in with a spring, the active icon lifts slightly and the badge pops.
 */
export function TabBar({ state, descriptors, emitter, navigateToTab }: TabBarProps) {
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.bar, { paddingBottom: Math.max(insets.bottom, spacing(1.5)) }]}>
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
    </View>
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
    backgroundColor: colors.blanc,
    borderTopWidth: 1,
    borderTopColor: colors.bordure,
    paddingTop: spacing(1),
  },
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
