import { StyleSheet, View } from 'react-native';

import { Button, Card, LineBadge, Text } from '@/components/ui';
import { colors, fonts, radius, spacing } from '@/constants/theme';
import type { Service } from '@/types/models';
import { formatTime } from '@/utils/format';

type TodayServiceCardProps = {
  service: Service;
  onStart: () => void;
  starting?: boolean;
};

/** Marine "Service du jour" card on Accueil (maquette p.4). */
export function TodayServiceCard({ service, onStart, starting }: TodayServiceCardProps) {
  const inProgress = service.status === 'in_progress';

  return (
    <Card tone="dark" style={styles.card}>
      <View style={styles.header}>
        <Text variant="caption" color="marineTexte">
          {inProgress ? 'Service en cours' : 'Service du jour'}
        </Text>
        <View style={styles.busPill}>
          <Text variant="small" color="blanc" style={styles.bold}>
            Bus n° {service.busNumber}
          </Text>
        </View>
      </View>

      <View style={styles.line}>
        <LineBadge line={service.line} size="lg" tone="solid" />
        <View style={styles.flex}>
          <Text variant="cardTitle" color="blanc">
            Ligne {service.line}
          </Text>
          <Text color="marineTexte">
            {service.from} → {service.to}
          </Text>
        </View>
      </View>

      <View style={styles.figures}>
        <Figure label="Départ" value={formatTime(service.departureAt)} />
        <Figure label="Arrivée" value={formatTime(service.arrivalAt)} />
        <Figure label="Arrêts" value={String(service.stopsCount)} />
      </View>

      <Button
        title={inProgress ? 'Reprendre le trajet' : 'Démarrer le service'}
        icon={inProgress ? 'navigation' : 'play'}
        onPress={onStart}
        loading={starting}
      />
    </Card>
  );
}

function Figure({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.flex}>
      <Text variant="small" color="marineTexte">
        {label}
      </Text>
      <Text variant="figure" color="blanc">
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { gap: spacing(2.5) },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  busPill: {
    paddingHorizontal: spacing(1.5),
    paddingVertical: spacing(0.5),
    borderRadius: radius.full,
    backgroundColor: colors.marineSurface,
  },
  bold: { fontFamily: fonts.bold },
  line: { flexDirection: 'row', alignItems: 'center', gap: spacing(2) },
  flex: { flex: 1 },
  figures: {
    flexDirection: 'row',
    paddingVertical: spacing(2),
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: colors.marineSurface,
  },
});
