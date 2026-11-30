import { Pressable, StyleSheet, View, type LayoutChangeEvent } from 'react-native';

import { Button, Icon, Pill, ProgressBar, Text } from '@/components/ui';
import { colors, radius, spacing } from '@/constants/theme';
import { formatDistance, formatDuration } from '@/utils/format';
import type { TripProgress } from '@/utils/trip';

type NextStopSheetProps = {
  progress: TripProgress;
  serving: boolean;
  onServe: () => void;
  onReport: () => void;
  onFinish: () => void;
  onOpenItinerary: () => void;
  onLayout?: (e: LayoutChangeEvent) => void;
};

/** White bottom panel of the Trajet screen: next stop, progress, actions (maquette p.7). */
export function NextStopSheet({
  progress,
  serving,
  onServe,
  onReport,
  onFinish,
  onOpenItinerary,
  onLayout,
}: NextStopSheetProps) {
  const { nextStop, punctuality } = progress;

  const eta = [
    progress.minutesToNext !== null &&
      (progress.minutesToNext > 0 ? `dans ${progress.minutesToNext} min` : 'maintenant'),
    progress.metersToNext !== null && formatDistance(progress.metersToNext),
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <View style={styles.sheet} onLayout={onLayout}>
      <View style={styles.handle} />

      {nextStop ? (
        <>
          <View style={styles.row}>
            <Text variant="caption" color="texteSecondaire">
              Prochain arrêt
            </Text>
            {punctuality.kind === 'late' ? (
              <Pill tone="warning" label={`Retard ${formatDuration(punctuality.minutes)}`} />
            ) : (
              <Pill tone="success" label="À l’heure" />
            )}
          </View>
          <Text variant="screenTitle" numberOfLines={2}>
            {nextStop.name}
          </Text>
          {eta.length > 0 && (
            <View style={styles.eta}>
              <Icon name="clock" size={16} color={colors.texteSecondaire} />
              <Text color="texteSecondaire">{eta}</Text>
            </View>
          )}
        </>
      ) : (
        <>
          <Text variant="caption" color="texteSecondaire">
            Terminus atteint
          </Text>
          <Text variant="screenTitle">Tous les arrêts sont desservis</Text>
        </>
      )}

      <View style={styles.progress}>
        <View style={styles.row}>
          <Text variant="small" color="texteSecondaire">
            {progress.nextIndex !== null
              ? `Arrêt ${progress.nextIndex} sur ${progress.total}`
              : `${progress.servedCount} / ${progress.total} arrêts`}
          </Text>
          <Pressable
            accessibilityRole="link"
            hitSlop={12}
            onPress={onOpenItinerary}
            style={styles.link}>
            <Text variant="label">Voir l’itinéraire</Text>
            <Icon name="chevron-right" size={18} />
          </Pressable>
        </View>
        <ProgressBar value={progress.ratio} />
      </View>

      <View style={styles.actions}>
        <Button
          title="Signaler"
          icon="alert-triangle"
          variant="secondary"
          onPress={onReport}
          style={styles.secondary}
        />
        {nextStop ? (
          <Button
            title="Arrêt desservi"
            icon="check"
            loading={serving}
            onPress={onServe}
            style={styles.primary}
          />
        ) : (
          <Button title="Terminer" icon="flag" onPress={onFinish} style={styles.primary} />
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  sheet: {
    gap: spacing(1.5),
    paddingHorizontal: spacing(2.5),
    paddingTop: spacing(1),
    paddingBottom: spacing(2),
    backgroundColor: colors.blanc,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    borderWidth: 1,
    borderBottomWidth: 0,
    borderColor: colors.bordure,
  },
  handle: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    borderRadius: radius.full,
    backgroundColor: colors.bordure,
  },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  eta: { flexDirection: 'row', alignItems: 'center', gap: spacing(1) },
  progress: { gap: spacing(1) },
  link: { flexDirection: 'row', alignItems: 'center', gap: spacing(0.5) },
  actions: { flexDirection: 'row', gap: spacing(1.5), marginTop: spacing(0.5) },
  secondary: { flex: 2, paddingHorizontal: spacing(1) },
  primary: { flex: 3, paddingHorizontal: spacing(1) },
});
