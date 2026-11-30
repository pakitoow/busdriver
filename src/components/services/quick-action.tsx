import { Pressable, StyleSheet, View } from 'react-native';

import { Icon, Text, type IconName } from '@/components/ui';
import { colors, radius, spacing, type ColorName } from '@/constants/theme';

type QuickActionProps = {
  icon: IconName;
  label: string;
  /** Background of the icon square. */
  tone: Extract<ColorName, 'ambreFond' | 'marineFond'>;
  onPress: () => void;
};

/** Shortcut tile on Accueil ("Signaler un incident", "Appeler le dépôt"). */
export function QuickAction({ icon, label, tone, onPress }: QuickActionProps) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.tile, pressed && styles.pressed]}>
      <View style={[styles.icon, { backgroundColor: colors[tone] }]}>
        <Icon name={icon} />
      </View>
      <Text variant="label" style={styles.label}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tile: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing(1.5),
    padding: spacing(2),
    backgroundColor: colors.blanc,
    borderWidth: 1,
    borderColor: colors.bordure,
    borderRadius: radius.lg,
  },
  pressed: { opacity: 0.8 },
  icon: {
    width: 44,
    height: 44,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: { flex: 1 },
});
