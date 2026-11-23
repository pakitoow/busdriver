import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { useEffect } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/ui/app-text';
import { Icon, type IconName } from '@/components/ui/icon';
import { triggerHaptic } from '@/components/ui/pressable-3d';
import { colors, fonts } from '@/constants/theme';

const TABS: Record<string, { label: string; icon: IconName; badge?: number }> = {
  index: { label: 'Accueil', icon: 'home' },
  planning: { label: 'Planning', icon: 'planning' },
  trajet: { label: 'Trajet', icon: 'trajet' },
  messages: { label: 'Messages', icon: 'messages', badge: 2 },
  profil: { label: 'Profil', icon: 'profil' },
};

export function TabBar({ state, navigation }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.bar, { paddingBottom: Math.max(insets.bottom, 10) }]}>
      {state.routes.map((route, index) => {
        const config = TABS[route.name];
        if (!config) return null;
        const focused = state.index === index;
        return (
          <TabItem
            key={route.key}
            {...config}
            focused={focused}
            onPress={() => {
              const event = navigation.emit({
                type: 'tabPress',
                target: route.key,
                canPreventDefault: true,
              });
              if (!focused && !event.defaultPrevented) {
                triggerHaptic('light');
                navigation.navigate(route.name);
              }
            }}
          />
        );
      })}
    </View>
  );
}

type TabItemProps = {
  label: string;
  icon: IconName;
  badge?: number;
  focused: boolean;
  onPress: () => void;
};

function TabItem({ label, icon, badge, focused, onPress }: TabItemProps) {
  const active = useSharedValue(focused ? 1 : 0);
  const bounce = useSharedValue(0);

  useEffect(() => {
    active.value = withSpring(focused ? 1 : 0, { damping: 15, stiffness: 220 });
    if (focused) {
      bounce.value = withSequence(withTiming(-4, { duration: 120 }), withSpring(0, { damping: 8 }));
    }
  }, [focused, active, bounce]);

  const pillStyle = useAnimatedStyle(() => ({
    opacity: active.value,
    transform: [{ scaleX: 0.5 + active.value * 0.5 }, { scaleY: 0.7 + active.value * 0.3 }],
  }));

  const iconStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: bounce.value }],
  }));

  return (
    <Pressable
      onPress={onPress}
      style={styles.item}
      accessibilityRole="tab"
      accessibilityState={{ selected: focused }}
      accessibilityLabel={label}>
      <View style={styles.iconWrap}>
        <Animated.View style={[styles.pill, pillStyle]} />
        <Animated.View style={iconStyle}>
          <Icon
            name={icon}
            size={22}
            color={focused ? colors.marine : colors.texteSecondaire}
            bold={focused}
          />
        </Animated.View>
        {badge ? (
          <View style={styles.badge}>
            <AppText variant="caption" color={colors.blanc} style={styles.badgeText}>
              {badge}
            </AppText>
          </View>
        ) : null}
      </View>
      <AppText
        variant="caption"
        color={focused ? colors.marine : colors.texteSecondaire}
        style={focused && { fontFamily: fonts.bold }}>
        {label}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    backgroundColor: colors.blanc,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.bordure,
    paddingTop: 8,
  },
  item: {
    flex: 1,
    alignItems: 'center',
    gap: 3,
  },
  iconWrap: {
    width: 56,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pill: {
    ...StyleSheet.absoluteFill,
    borderRadius: 16,
    backgroundColor: colors.alerteFond,
  },
  badge: {
    position: 'absolute',
    top: -2,
    right: 8,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    paddingHorizontal: 4,
    backgroundColor: colors.danger,
    borderWidth: 2,
    borderColor: colors.blanc,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: {
    fontFamily: fonts.bold,
    fontSize: 10,
    lineHeight: 12,
  },
});
