import { StyleSheet, View } from 'react-native';
import Animated, { ZoomIn } from 'react-native-reanimated';

import { Icon, Text, type IconName } from '@/components/ui';
import { PressableScale } from '@/components/ui/pressable-scale';
import { colors, layout, radius, spacing } from '@/constants/theme';

type TypeTileProps = {
  label: string;
  icon: IconName;
  selected: boolean;
  onPress: () => void;
};

export function TypeTile({ label, icon, selected, onPress }: TypeTileProps) {
  return (
    <PressableScale
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      onPress={onPress}
      haptic="light"
      scaleTo={0.95}
      containerStyle={styles.container}
      style={[styles.tile, selected && styles.tileSelected]}>
      <View style={[styles.iconBox, selected && styles.iconBoxSelected]}>
        {/* Re-keyed on selection so the icon pops when the tile is chosen. */}
        <Animated.View key={String(selected)} entering={selected ? ZoomIn.springify() : undefined}>
          <Icon name={icon} size={20} />
        </Animated.View>
      </View>
      <Text variant="label" style={styles.label}>
        {label}
      </Text>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  container: { flexBasis: '47%', flexGrow: 1 },
  tile: {
    flexGrow: 1,
    minHeight: layout.minTouchTarget + spacing(4),
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing(1.5),
    padding: spacing(1.5),
    backgroundColor: colors.blanc,
    borderWidth: 1.5,
    borderColor: colors.bordure,
    borderRadius: radius.md,
  },
  tileSelected: { backgroundColor: colors.ambreFond, borderColor: colors.marine },
  iconBox: {
    width: layout.minTouchTarget + 4,
    height: layout.minTouchTarget + 4,
    borderRadius: radius.sm,
    backgroundColor: colors.fond,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconBoxSelected: { backgroundColor: colors.ambre },
  label: { flex: 1 },
});
