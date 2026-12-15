import { StyleSheet, View } from 'react-native';

import { LineBadge, Pill, Text } from '@/components/ui';
import { PressableScale } from '@/components/ui/pressable-scale';
import { colors, radius, spacing } from '@/constants/theme';
import type { Service } from '@/types/models';
import { formatTime } from '@/utils/format';

/** Service card in the Planning list: "07:30 – 08:25 / Centre-ville → Campus / Bus n° 214". */
export function PlanningServiceCard({
  service,
  onPress,
}: {
  service: Service;
  onPress: () => void;
}) {
  const hours = `${formatTime(service.departureAt)} – ${formatTime(service.arrivalAt)}`;
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={`${hours}, ligne ${service.line}, ${service.from} vers ${service.to}`}
      onPress={onPress}
      style={styles.card}>
      <LineBadge line={service.line} />
      <View style={styles.flex}>
        <Text variant="figure">{hours}</Text>
        <Text variant="label">
          {service.from} → {service.to}
        </Text>
        <Text variant="small" color="texteSecondaire">
          Bus n° {service.busNumber}
        </Text>
      </View>
      {service.status === 'done' && <Pill tone="success" label="Terminé" />}
      {service.status === 'in_progress' && <Pill tone="warning" label="En cours" />}
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing(2),
    padding: spacing(2.5),
    backgroundColor: colors.blanc,
    borderWidth: 1,
    borderColor: colors.bordure,
    borderRadius: radius.lg,
  },
  flex: { flex: 1, gap: spacing(0.25) },
});
