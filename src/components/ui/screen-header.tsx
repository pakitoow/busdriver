import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { colors, layout, spacing } from '@/constants/theme';

import { Icon, type IconName } from './icon';
import { PressableScale } from './pressable-scale';
import { Text } from './text';

type ScreenHeaderProps = {
  title: string;
  subtitle?: string;
  /** Shows the round back button (pushed screens). */
  showBack?: boolean;
  right?: ReactNode;
};

/** Screen title block: optional back button + 26 px title + grey subtitle. */
export function ScreenHeader({ title, subtitle, showBack, right }: ScreenHeaderProps) {
  return (
    <View style={styles.row}>
      {showBack && <BackButton />}
      <View style={styles.titles}>
        <Text variant="screenTitle" accessibilityRole="header">
          {title}
        </Text>
        {subtitle && <Text color="texteSecondaire">{subtitle}</Text>}
      </View>
      {right}
    </View>
  );
}

export function BackButton({ size }: { size?: 'sm' | 'md' }) {
  return (
    <RoundIconButton
      icon="chevron-left"
      accessibilityLabel="Retour"
      size={size}
      onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
    />
  );
}

/** White circular icon button (back, notifications, call, week arrows). */
export function RoundIconButton({
  icon,
  onPress,
  accessibilityLabel,
  size = 'md',
}: {
  icon: IconName;
  onPress?: () => void;
  accessibilityLabel: string;
  size?: 'sm' | 'md';
}) {
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      scaleTo={0.9}
      haptic="light"
      hitSlop={size === 'sm' ? 4 : 0}
      style={[styles.round, size === 'sm' && styles.roundSmall]}>
      <Icon name={icon} size={size === 'sm' ? 20 : 22} />
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing(2) },
  titles: { flex: 1, gap: spacing(0.25) },
  round: {
    width: layout.minTouchTarget + 4,
    height: layout.minTouchTarget + 4,
    borderRadius: 999,
    backgroundColor: colors.blanc,
    borderWidth: 1,
    borderColor: colors.bordure,
    alignItems: 'center',
    justifyContent: 'center',
  },
  roundSmall: { width: 40, height: 40 },
});
