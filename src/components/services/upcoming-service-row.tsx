import { Pressable, StyleSheet, View } from 'react-native';

import { Icon, LineBadge, Text } from '@/components/ui';
import { colors, layout, spacing } from '@/constants/theme';
import type { Service } from '@/types/models';
import { formatDuration, formatTime, minutesBetween } from '@/utils/format';

type UpcomingServiceRowProps = {
  service: Service;
  onPress: () => void;
  /** Draws the separator above the row. */
  separator?: boolean;
};

/** "10:00 · [7] · Vers Centre-ville · Bus n° 214 · 55 min ›" (Accueil, Prochains services). */
export function UpcomingServiceRow({ service, onPress, separator }: UpcomingServiceRowProps) {
  const duration = formatDuration(minutesBetween(service.departureAt, service.arrivalAt));
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${formatTime(service.departureAt)}, ligne ${service.line} vers ${service.to}`}
      onPress={onPress}
      style={({ pressed }) => [
        styles.row,
        separator && styles.separator,
        pressed && styles.pressed,
      ]}>
      <Text variant="figure" style={styles.time}>
        {formatTime(service.departureAt)}
      </Text>
      <LineBadge line={service.line} />
      <View style={styles.flex}>
        <Text variant="label">Vers {service.to}</Text>
        <Text variant="small" color="texteSecondaire">
          Bus n° {service.busNumber} · {duration}
        </Text>
      </View>
      <Icon name="chevron-right" color={colors.texteSecondaire} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: layout.minTouchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing(1.5),
    paddingHorizontal: spacing(2),
    paddingVertical: spacing(1.5),
  },
  separator: { borderTopWidth: 1, borderTopColor: colors.bordure },
  pressed: { backgroundColor: colors.fond },
  time: { width: 56 },
  flex: { flex: 1 },
});
