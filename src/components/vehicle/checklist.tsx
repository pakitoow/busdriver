import { Pressable, StyleSheet, View } from 'react-native';

import { Card, Icon, Text } from '@/components/ui';
import { colors, layout, radius, spacing } from '@/constants/theme';
import type { FuelLevel, VehicleCheckItem } from '@/types/models';

export const CHECK_ITEMS: { value: VehicleCheckItem; label: string }[] = [
  { value: 'tires', label: 'Pneus et roues' },
  { value: 'brakes', label: 'Freins' },
  { value: 'lights', label: 'Feux et clignotants' },
  { value: 'mirrors', label: 'Rétroviseurs' },
  { value: 'doors_ramp', label: 'Portes et rampe d’accès' },
  { value: 'cleanliness', label: 'Propreté intérieure' },
];

export const FUEL_OPTIONS: { value: FuelLevel; label: string; accessibilityLabel: string }[] = [
  { value: 'quarter', label: '¼', accessibilityLabel: 'Un quart' },
  { value: 'half', label: '½', accessibilityLabel: 'Moitié' },
  { value: 'three_quarters', label: '¾', accessibilityLabel: 'Trois quarts' },
  { value: 'full', label: 'Plein', accessibilityLabel: 'Plein' },
];

type ChecklistProps = {
  checked: Set<VehicleCheckItem>;
  onToggle: (item: VehicleCheckItem) => void;
};

/** The 6 points to check before leaving (maquette p.6). */
export function Checklist({ checked, onToggle }: ChecklistProps) {
  return (
    <Card padded={false}>
      {CHECK_ITEMS.map((item, index) => {
        const isChecked = checked.has(item.value);
        return (
          <Pressable
            key={item.value}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: isChecked }}
            accessibilityLabel={item.label}
            onPress={() => onToggle(item.value)}
            style={[styles.row, index > 0 && styles.separator]}>
            <View style={[styles.box, isChecked && styles.boxChecked]}>
              {isChecked && <Icon name="check" size={16} color={colors.blanc} />}
            </View>
            <Text>{item.label}</Text>
          </Pressable>
        );
      })}
    </Card>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: layout.inputHeight,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing(2),
    paddingHorizontal: spacing(2),
  },
  separator: { borderTopWidth: 1, borderTopColor: colors.bordure },
  box: {
    width: 24,
    height: 24,
    borderRadius: radius.sm / 2,
    borderWidth: 2,
    borderColor: colors.bordure,
    alignItems: 'center',
    justifyContent: 'center',
  },
  boxChecked: { backgroundColor: colors.marine, borderColor: colors.marine },
});
