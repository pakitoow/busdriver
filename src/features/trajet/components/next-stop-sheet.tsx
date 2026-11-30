import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, useAnimatedStyle, type SharedValue } from 'react-native-reanimated';

import { AppText } from '@/components/ui/app-text';
import { Icon } from '@/components/ui/symbol-icon';
import { Pressable3D } from '@/components/ui/pressable-3d';
import { shadows } from '@/components/ui/shadows';
import { SwipeSheet } from '@/components/ui/swipe-sheet';
import { colors, fonts, radius, spacing } from '@/constants/theme';

import { LAST_STOP_INDEX, LINE, STOPS } from '../data/line-7';
import type { TripPhase } from '../trip-context';
import { formatClock, formatDistance } from '../utils/format';

const UPCOMING_COUNT = 4;

type NextStopSheetProps = {
  phase: TripPhase;
  nextStopIndex: number;
  progress: SharedValue<number>;
  etaMin: number;
  distanceToNextM: number;
  delayMin: number;
  servedCount: number;
  reports: number;
  /** Hauteur visible du panneau replié (pour centrer la carte et placer les boutons). */
  onCollapsedHeight?: (height: number) => void;
  /** `true` quand le panneau est déplié. */
  onExpandedChange?: (expanded: boolean) => void;
  onReport: () => void;
  onServe: () => void;
  onShowItinerary: () => void;
  onFinish: () => void;
};

/**
 * Panneau toujours présent sur l'écran Trajet :
 * - replié : seulement le prochain arrêt, pour laisser voir toute la carte ;
 * - déplié (glisser vers le haut) : progression, actions (Signaler, Arrêt desservi,
 *   Récapitulatif…), détails du service et arrêts suivants.
 */
export function NextStopSheet({
  phase,
  nextStopIndex,
  progress,
  etaMin,
  distanceToNextM,
  delayMin,
  servedCount,
  reports,
  onCollapsedHeight,
  onExpandedChange,
  onReport,
  onServe,
  onShowItinerary,
  onFinish,
}: NextStopSheetProps) {
  const stop = STOPS[Math.min(nextStopIndex, LAST_STOP_INDEX)];
  const finished = phase === 'done' || phase === 'ended';

  const caption =
    phase === 'dwell'
      ? 'À l’arrêt'
      : phase === 'done'
        ? 'Terminus atteint'
        : phase === 'ended'
          ? 'Service interrompu'
          : 'Prochain arrêt';

  const meta =
    phase === 'dwell'
      ? 'Montée et descente des voyageurs'
      : finished
        ? 'Tous les voyageurs sont descendus ?'
        : `dans ${Math.max(1, Math.ceil(etaMin))} min · ${formatDistance(distanceToNextM)}`;

  const delay = Math.round(delayMin);
  const upcoming = finished
    ? []
    : STOPS.slice(nextStopIndex + 1, nextStopIndex + 1 + UPCOMING_COUNT);

  return (
    <SwipeSheet
      onPeekHeight={onCollapsedHeight}
      onExpandedChange={onExpandedChange}
      peek={
        <View style={styles.peek}>
          <View style={styles.rowBetween}>
            <AppText variant="overline" color={colors.texteSecondaire}>
              {caption}
            </AppText>
            <DelayPill delayMin={delayMin} />
          </View>

          <Animated.View key={stop.id} entering={FadeIn.duration(200)}>
            <AppText variant="display" numberOfLines={1}>
              {stop.name}
            </AppText>
          </Animated.View>

          <View style={styles.metaRow}>
            <Icon name="clock" size={16} color={colors.texteSecondaire} />
            <AppText color={colors.texteSecondaire}>{meta}</AppText>
          </View>
        </View>
      }>
      {/* --- Visible une fois le panneau déplié (glisser vers le haut) --- */}
      <View style={styles.expanded}>
        <View style={styles.progressBlock}>
          <View style={styles.rowBetween}>
            <AppText variant="caption" color={colors.texteSecondaire}>
              Arrêt {Math.min(nextStopIndex + 1, STOPS.length)} sur {STOPS.length}
            </AppText>
            <Pressable onPress={onShowItinerary} hitSlop={10} style={styles.link}>
              <AppText variant="label">Voir l’itinéraire</AppText>
              <Icon name="chevronRight" size={14} color={colors.marine} bold />
            </Pressable>
          </View>
          <ProgressBar progress={progress} />
        </View>

        <View style={styles.actions}>
          <Pressable3D
            containerStyle={styles.flexOne}
            style={[styles.button, styles.secondary]}
            onPress={onReport}>
            <Icon name="warning" size={18} color={colors.marine} />
            <AppText variant="bodyBold">Signaler</AppText>
          </Pressable3D>

          {finished ? (
            <Pressable3D
              containerStyle={styles.flexPrimary}
              style={[styles.button, styles.primary, shadows.amber]}
              haptic="medium"
              onPress={onFinish}>
              <Icon name="flag" size={18} color={colors.marine} />
              <AppText variant="bodyBold">
                {phase === 'ended' ? 'Récapitulatif' : 'Terminer le service'}
              </AppText>
            </Pressable3D>
          ) : (
            <Pressable3D
              containerStyle={styles.flexPrimary}
              style={[
                styles.button,
                styles.primary,
                shadows.amber,
                phase === 'dwell' && styles.highlight,
              ]}
              haptic="success"
              onPress={onServe}>
              <Icon name="check" size={18} color={colors.marine} bold />
              <AppText variant="bodyBold">Arrêt desservi</AppText>
            </Pressable3D>
          )}
        </View>
      </View>

      <View style={styles.details}>
        <AppText variant="overline" color={colors.texteSecondaire}>
          Détails du service
        </AppText>
        <View style={styles.grid}>
          <InfoCell label="Ligne" value={`${LINE.number} · Bus n° ${LINE.busNumber}`} />
          <InfoCell label="Départ" value={STOPS[0].time} />
          <InfoCell
            label="Arrivée prévue"
            value={formatClock(STOPS[LAST_STOP_INDEX].minutes + Math.max(0, delay))}
            tone={delay > 3 ? 'alerte' : undefined}
          />
          <InfoCell label="Arrêts desservis" value={`${servedCount} / ${STOPS.length}`} />
          <InfoCell label="Signalements" value={`${reports}`} />
          <InfoCell label="Terminus" value={LINE.destination} />
        </View>

        {upcoming.length > 0 ? (
          <>
            <AppText variant="overline" color={colors.texteSecondaire} style={styles.sectionTitle}>
              Arrêts suivants
            </AppText>
            <View style={styles.upcoming}>
              {upcoming.map((s, i) => (
                <View key={s.id} style={[styles.upcomingRow, i > 0 && styles.upcomingDivider]}>
                  <AppText
                    variant="label"
                    color={colors.texteSecondaire}
                    style={styles.upcomingTime}>
                    {s.time}
                  </AppText>
                  <AppText numberOfLines={1} style={styles.flexOne}>
                    {s.name}
                  </AppText>
                  {delay > 0 ? (
                    <AppText
                      variant="caption"
                      color={delay > 3 ? colors.alerte : colors.texteSecondaire}>
                      {formatClock(s.minutes + delay)}
                    </AppText>
                  ) : null}
                </View>
              ))}
            </View>
          </>
        ) : null}
      </View>
    </SwipeSheet>
  );
}

function DelayPill({ delayMin }: { delayMin: number }) {
  const rounded = Math.round(delayMin);
  const late = rounded > 3;
  const early = rounded < -1;
  const label = late ? `Retard +${rounded} min` : early ? `En avance ${-rounded} min` : 'À l’heure';
  return (
    <Animated.View
      key={label}
      entering={FadeIn}
      style={[styles.pill, { backgroundColor: late ? colors.alerteFond : colors.succesFond }]}>
      <AppText variant="label" color={late ? colors.alerte : colors.succes}>
        {label}
      </AppText>
    </Animated.View>
  );
}

function ProgressBar({ progress }: { progress: SharedValue<number> }) {
  const fill = useAnimatedStyle(() => ({
    width: `${Math.min(100, Math.max(3, ((progress.value + 1) / STOPS.length) * 100))}%`,
  }));

  return (
    <View style={styles.track}>
      <Animated.View style={[styles.fill, fill]} />
    </View>
  );
}

function InfoCell({ label, value, tone }: { label: string; value: string; tone?: 'alerte' }) {
  return (
    <View style={styles.cell}>
      <AppText variant="caption" color={colors.texteSecondaire}>
        {label}
      </AppText>
      <AppText
        variant="bodyBold"
        numberOfLines={1}
        color={tone === 'alerte' ? colors.alerte : undefined}>
        {value}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  peek: {
    paddingHorizontal: spacing(2.5),
    paddingTop: spacing(0.5),
    paddingBottom: spacing(1.5),
    gap: spacing(1),
  },
  expanded: {
    paddingHorizontal: spacing(2.5),
    paddingBottom: spacing(2.5),
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  pill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  progressBlock: { gap: spacing(1) },
  link: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  track: {
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.bordure,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: 4,
    backgroundColor: colors.ambre,
  },
  actions: { flexDirection: 'row', gap: spacing(1.5), marginTop: spacing(2) },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing(1),
    height: 54,
    borderRadius: radius.md,
    paddingHorizontal: spacing(2),
  },
  secondary: {
    borderWidth: 1.5,
    borderColor: colors.bordure,
    backgroundColor: colors.blanc,
  },
  primary: { backgroundColor: colors.ambre },
  highlight: { borderWidth: 2, borderColor: colors.marine },
  flexOne: { flex: 1 },
  flexPrimary: { flex: 1.5 },
  details: {
    paddingHorizontal: spacing(2.5),
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.bordure,
    paddingTop: spacing(2),
    paddingBottom: spacing(2),
    gap: spacing(1),
  },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing(1) },
  cell: {
    flexGrow: 1,
    flexBasis: '45%',
    gap: 2,
    padding: spacing(1.5),
    borderRadius: radius.md,
    backgroundColor: colors.fond,
  },
  sectionTitle: { marginTop: spacing(1.5) },
  upcoming: {
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.bordure,
    paddingHorizontal: spacing(1.5),
  },
  upcomingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing(1.5),
    paddingVertical: spacing(1.25),
  },
  upcomingDivider: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.bordure },
  upcomingTime: { width: 44, fontFamily: fonts.bold },
});
