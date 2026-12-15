import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { PlanningServiceCard } from '@/components/services/planning-service-card';
import { WeekStrip } from '@/components/services/week-strip';
import { EmptyView, ErrorView, LoadingView, RoundIconButton, Screen, Text } from '@/components/ui';
import { enterFade, enterUp, exitFade, layoutGlide } from '@/components/ui/motion';
import { spacing } from '@/constants/theme';
import { useApi } from '@/hooks/use-api';
import * as api from '@/services/api';
import {
  addDays,
  formatDuration,
  formatLongDate,
  formatWeekRange,
  fromDayKey,
  minutesBetween,
  startOfWeek,
  toDayKey,
} from '@/utils/format';

/** Maquette page 5 — Planning de la semaine. */
export default function PlanningScreen() {
  const [selected, setSelected] = useState(() => toDayKey(new Date()));
  const monday = startOfWeek(fromDayKey(selected));
  const from = toDayKey(monday);
  const to = toDayKey(addDays(monday, 6));

  const { data, error, loading, refreshing, reload } = useApi(`week:${from}`, () =>
    api.getServices(from, to)
  );

  const busyDays = new Set(data?.map((s) => toDayKey(new Date(s.departureAt))));
  const dayServices = data?.filter((s) => toDayKey(new Date(s.departureAt)) === selected) ?? [];
  const drivingMinutes = dayServices.reduce(
    (sum, s) => sum + minutesBetween(s.departureAt, s.arrivalAt),
    0
  );

  /** Previous/next week: keep the same weekday. */
  const shiftWeek = (weeks: number) =>
    setSelected(toDayKey(addDays(fromDayKey(selected), weeks * 7)));

  return (
    <Screen
      edges={['top']}
      onRefresh={reload}
      refreshing={refreshing}
      title="Planning"
      subtitle={formatWeekRange(monday)}
      headerRight={
        <View style={styles.arrows}>
          <RoundIconButton
            icon="chevron-left"
            accessibilityLabel="Semaine précédente"
            onPress={() => shiftWeek(-1)}
          />
          <RoundIconButton
            icon="chevron-right"
            accessibilityLabel="Semaine suivante"
            onPress={() => shiftWeek(1)}
          />
        </View>
      }>
      <WeekStrip monday={monday} selected={selected} busyDays={busyDays} onSelect={setSelected} />

      {loading && <LoadingView />}
      {!data && error && <ErrorView message={error} onRetry={reload} />}

      {data && (
        <View style={styles.day}>
          <Animated.View key={selected} entering={enterFade}>
            <Text variant="cardTitle">{formatLongDate(fromDayKey(selected))}</Text>
            {dayServices.length > 0 && (
              <Text color="texteSecondaire">
                {dayServices.length} service{dayServices.length > 1 ? 's' : ''} ·{' '}
                {formatDuration(drivingMinutes)} de conduite
              </Text>
            )}
          </Animated.View>

          {dayServices.length === 0 ? (
            <Animated.View key={`rest-${selected}`} entering={enterUp(1)} exiting={exitFade}>
              <EmptyView icon="coffee" title="Repos" message="Aucun service prévu ce jour-là." />
            </Animated.View>
          ) : (
            dayServices.map((service, index) => (
              <Animated.View
                key={service.id}
                entering={enterUp(index + 1)}
                exiting={exitFade}
                layout={layoutGlide}>
                <PlanningServiceCard
                  service={service}
                  onPress={() =>
                    router.push({ pathname: '/service/[id]', params: { id: service.id } })
                  }
                />
              </Animated.View>
            ))
          )}
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  arrows: { flexDirection: 'row', gap: spacing(1) },
  day: { gap: spacing(1.5) },
});
