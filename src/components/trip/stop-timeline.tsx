import { StyleSheet, View } from 'react-native';

import { Card, Icon, Pill, Text } from '@/components/ui';
import { colors, fonts, radius, spacing } from '@/constants/theme';
import type { Service, Stop } from '@/types/models';
import { formatDuration, formatTime, minutesBetween } from '@/utils/format';

/** Live progress of the next stop (optional). */
type TripProgress = {
  minutesToNext: number | null;
  punctuality: { kind: 'on_time' } | { kind: 'late'; minutes: number };
};

const DOT = 18;

/** Chips under the Itinéraire title: "14 arrêts · 55 min · Bus n° 214". */
export function ServiceChips({ service }: { service: Service }) {
  const chips = [
    `${service.stopsCount} arrêts`,
    formatDuration(minutesBetween(service.departureAt, service.arrivalAt)),
    `Bus n° ${service.busNumber}`,
  ];
  return (
    <View style={styles.chips}>
      {chips.map((chip) => (
        <View key={chip} style={styles.chip}>
          <Text variant="small" style={styles.chipText}>
            {chip}
          </Text>
        </View>
      ))}
    </View>
  );
}

type StopTimelineProps = {
  stops: Stop[];
  /** Live progress (service in progress): shows "Dans 3 min" / "Retard" on the next stop. */
  progress?: TripProgress;
};

/** Vertical list of stops with their status (maquette p.8). */
export function StopTimeline({ stops, progress }: StopTimelineProps) {
  return (
    <Card padded={false} style={styles.card}>
      {stops.map((stop, index) => (
        <StopRow
          key={stop.id}
          stop={stop}
          isFirst={index === 0}
          isLast={index === stops.length - 1}
          progress={progress}
        />
      ))}
    </Card>
  );
}

function StopRow({
  stop,
  isFirst,
  isLast,
  progress,
}: {
  stop: Stop;
  isFirst: boolean;
  isLast: boolean;
  progress?: TripProgress;
}) {
  const served = stop.status === 'served';
  const next = stop.status === 'next';
  const lineAboveDone = served || next;

  return (
    <View
      style={[styles.row, next && styles.rowNext]}
      accessible
      accessibilityLabel={`${formatTime(stop.scheduledAt)}, ${stop.name}, ${statusLabel(stop, progress)}`}>
      <Text variant="label" color={served ? 'texteSecondaire' : 'marine'} style={styles.time}>
        {formatTime(stop.scheduledAt)}
      </Text>

      <View style={styles.rail}>
        <View
          style={[
            styles.segment,
            isFirst && styles.hidden,
            lineAboveDone && !isFirst && styles.segmentDone,
          ]}
        />
        <Dot stop={stop} isLast={isLast} />
        <View style={[styles.segment, isLast && styles.hidden, served && styles.segmentDone]} />
      </View>

      <Text
        variant={next || (isLast && stop.isTerminus) ? 'label' : 'body'}
        color={served ? 'texteSecondaire' : 'marine'}
        style={[styles.name, next && styles.nameNext]}
        numberOfLines={1}>
        {stop.name}
      </Text>

      <StatusLabel stop={stop} isLast={isLast} progress={progress} />
    </View>
  );
}

function Dot({ stop, isLast }: { stop: Stop; isLast: boolean }) {
  if (stop.status === 'served') {
    return (
      <View style={[styles.dot, styles.dotServed]}>
        <Icon name="check" size={11} color={colors.blanc} />
      </View>
    );
  }
  if (stop.status === 'next') return <View style={[styles.dot, styles.dotNext]} />;
  if (isLast) return <View style={[styles.dot, styles.dotTerminus]} />;
  return <View style={[styles.dot, styles.dotUpcoming]} />;
}

function statusLabel(stop: Stop, progress?: TripProgress): string {
  switch (stop.status) {
    case 'served':
      return 'Desservi';
    case 'skipped':
      return 'Non desservi';
    case 'next':
      if (progress?.punctuality.kind === 'late')
        return `Retard ${formatDuration(progress.punctuality.minutes)}`;
      return progress?.minutesToNext ? `Dans ${progress.minutesToNext} min` : 'Maintenant';
    default:
      return stop.isTerminus ? 'Terminus' : 'À venir';
  }
}

function StatusLabel({
  stop,
  isLast,
  progress,
}: {
  stop: Stop;
  isLast: boolean;
  progress?: TripProgress;
}) {
  const label = statusLabel(stop, progress);
  if (stop.status === 'next') {
    return (
      <Pill tone={progress?.punctuality.kind === 'late' ? 'warning' : 'amber'} label={label} />
    );
  }
  if (stop.status === 'served') {
    return (
      <Text variant="small" color="succes" style={styles.status}>
        {label}
      </Text>
    );
  }
  if (stop.status === 'skipped') {
    return (
      <Text variant="small" color="danger" style={styles.status}>
        {label}
      </Text>
    );
  }
  if (isLast) {
    return (
      <Text variant="small" color="texteSecondaire" style={styles.status}>
        Terminus
      </Text>
    );
  }
  return null;
}

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing(1) },
  chip: {
    paddingHorizontal: spacing(1.5),
    paddingVertical: spacing(0.75),
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.bordure,
    backgroundColor: colors.blanc,
  },
  chipText: { fontFamily: fonts.bold, color: colors.marine },
  card: { paddingVertical: spacing(1) },
  row: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing(1.5),
    paddingHorizontal: spacing(2),
  },
  rowNext: { backgroundColor: colors.ambreFond },
  time: { width: 48 },
  rail: { width: DOT, alignSelf: 'stretch', alignItems: 'center' },
  segment: { flex: 1, width: 2, backgroundColor: colors.bordure },
  segmentDone: { backgroundColor: colors.marine },
  hidden: { backgroundColor: 'transparent' },
  dot: { borderRadius: radius.full, alignItems: 'center', justifyContent: 'center' },
  dotServed: { width: DOT, height: DOT, backgroundColor: colors.marine },
  dotNext: {
    width: DOT,
    height: DOT,
    backgroundColor: colors.ambre,
    borderWidth: 3,
    borderColor: colors.marine,
  },
  dotUpcoming: {
    width: 10,
    height: 10,
    backgroundColor: colors.blanc,
    borderWidth: 2,
    borderColor: colors.texteSecondaire,
  },
  dotTerminus: {
    width: DOT - 2,
    height: DOT - 2,
    backgroundColor: colors.blanc,
    borderWidth: 3,
    borderColor: colors.marine,
  },
  name: { flex: 1 },
  nameNext: { fontFamily: fonts.extraBold },
  status: { fontFamily: fonts.bold },
});
