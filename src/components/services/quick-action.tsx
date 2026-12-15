import { StyleSheet, View } from 'react-native';

import { Icon, Text, type IconName } from '@/components/ui';
import { PressableScale } from '@/components/ui/pressable-scale';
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
    <PressableScale
      accessibilityRole="button"
      onPress={onPress}
      haptic="light"
      containerStyle={styles.container}
      style={styles.tile}>
      <View style={[styles.icon, { backgroundColor: colors[tone] }]}>
        <Icon name={icon} />
      </View>
      <Text variant="label" style={styles.label}>
        {label}
      </Text>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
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
  icon: {
    width: 44,
    height: 44,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: { flex: 1 },
});
