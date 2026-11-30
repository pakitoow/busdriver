import type { ReactNode } from 'react';
import { Pressable, StyleSheet } from 'react-native';

import { Icon, Text, type IconName } from '@/components/ui';
import { colors, layout, spacing } from '@/constants/theme';

type SettingsRowProps = {
  icon: IconName;
  label: string;
  /** Right side: value text, pill, switch… */
  right?: ReactNode;
  onPress?: () => void;
  danger?: boolean;
  separator?: boolean;
  /** Hide the chevron (rows with a switch). */
  chevron?: boolean;
};

/** Row of the "Paramètres" card on Profil (maquette p.3). */
export function SettingsRow({
  icon,
  label,
  right,
  onPress,
  danger,
  separator,
  chevron = !!onPress && !danger,
}: SettingsRowProps) {
  return (
    <Pressable
      accessibilityRole={onPress ? 'button' : undefined}
      disabled={!onPress}
      onPress={onPress}
      style={({ pressed }) => [
        styles.row,
        separator && styles.separator,
        pressed && styles.pressed,
      ]}>
      <Icon name={icon} color={danger ? colors.danger : colors.marine} />
      <Text variant="label" color={danger ? 'danger' : 'marine'} style={styles.label}>
        {label}
      </Text>
      {right}
      {chevron && <Icon name="chevron-right" color={colors.texteSecondaire} />}
    </Pressable>
  );
}

export function SettingsValue({ children }: { children: string }) {
  return <Text color="texteSecondaire">{children}</Text>;
}

const styles = StyleSheet.create({
  row: {
    minHeight: layout.inputHeight + 4,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing(2),
    paddingHorizontal: spacing(2),
  },
  separator: { borderTopWidth: 1, borderTopColor: colors.bordure },
  pressed: { backgroundColor: colors.fond },
  label: { flex: 1 },
});
