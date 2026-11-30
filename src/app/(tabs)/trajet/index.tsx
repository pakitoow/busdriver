import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { NextStopSheet } from '@/components/trip/next-stop-sheet';
import { TripMap } from '@/components/trip/trip-map';
import { Card, EmptyView, ErrorView, LineBadge, LoadingView, Screen, Text } from '@/components/ui';
import { colors, layout, radius, spacing } from '@/constants/theme';
import { useApi } from '@/hooks/use-api';
import { useBusLocation, type BusLocation } from '@/hooks/use-bus-location';
import { useNow } from '@/hooks/use-now';
import * as api from '@/services/api';
import type { Service } from '@/types/models';
import { formatDuration, minutesBetween } from '@/utils/format';
import { confirmAction, showMessage } from '@/utils/dialog';
import { computeTripProgress } from '@/utils/trip';

/** Minimum delay between two positions sent to the depot. */
const POSITION_INTERVAL_MS = 30_000;

/** Maquette page 7 — Trajet en cours (carte). */
export default function TrajetScreen() {
  const now = useNow(10_000);
  const { data, error, loading, reload, setData } = useApi('trajet', async () => {
    const service = await api.getCurrentService();
    return { service, stops: service ? await api.getStops(service.id) : [] };
  });
  const service = data?.service ?? null;
  const location = useBusLocation(!!service);
  const [serving, setServing] = useState(false);
  const [sheetHeight, setSheetHeight] = useState(320);

  useShareBusPosition(service, location);

  if (loading) {
    return (
      <Screen edges={['top']}>
        <LoadingView />
      </Screen>
    );
  }
  if (!data) {
    return (
      <Screen edges={['top']}>
        <ErrorView message={error ?? 'Chargement impossible.'} onRetry={reload} />
      </Screen>
    );
  }
  if (!service) {
    return (
      <Screen edges={['top']}>
        <EmptyView
          icon="navigation"
          title="Aucun service en cours"
          message="Démarrez votre prochain service depuis l’accueil pour suivre le trajet."
          actionTitle="Aller à l’accueil"
          onAction={() => router.navigate('/')}
        />
      </Screen>
    );
  }

  const progress = computeTripProgress(data.stops, now, location.coords);
  const elapsed = service.startedAt ? minutesBetween(service.startedAt, now) : 0;

  async function serveNextStop() {
    const next = progress.nextStop;
    if (!service || !next) return;
    setServing(true);
    try {
      setData({ service, stops: await api.serveStop(service.id, next.position) });
    } catch (e) {
      showMessage('Action impossible', api.errorMessage(e));
      void reload(); // e.g. the stop was already served from another tap
    } finally {
      setServing(false);
    }
  }

  async function finish() {
    if (!service) return;
    const remaining = progress.total - progress.servedCount;
    if (remaining > 0) {
      const ok = await confirmAction({
        title: 'Terminer le service ?',
        message: `Il reste ${remaining} arrêt${remaining > 1 ? 's' : ''} non desservi${remaining > 1 ? 's' : ''}.`,
        confirmText: 'Terminer',
        destructive: true,
      });
      if (!ok) return;
    }
    router.push({ pathname: '/service-summary', params: { serviceId: service.id } });
  }

  return (
    <View style={styles.root}>
      <TripMap
        stops={data.stops}
        busPosition={progress.busPosition}
        edgePadding={{ top: 200, bottom: sheetHeight }}
      />

      <SafeAreaView edges={['top']} style={styles.top} pointerEvents="box-none">
        <Card style={styles.banner}>
          <LineBadge line={service.line} tone="solid" />
          <View style={styles.flex}>
            <Text variant="label" numberOfLines={1}>
              Vers {service.to}
            </Text>
            <View style={styles.status}>
              <View style={[styles.dot, location.status !== 'active' && styles.dotOff]} />
              <Text variant="small" color={location.status === 'active' ? 'succes' : 'alerte'}>
                En service · {gpsLabel(location.status)}
              </Text>
            </View>
          </View>
          <View style={styles.elapsed}>
            <Text variant="figure">{formatDuration(elapsed)}</Text>
            <Text variant="small" color="texteSecondaire">
              écoulées
            </Text>
          </View>
        </Card>

        <Pressable
          accessibilityRole="button"
          onPress={finish}
          style={({ pressed }) => [styles.finish, pressed && styles.pressed]}>
          <View style={styles.finishIcon} />
          <Text variant="label" color="danger">
            Terminer le service
          </Text>
        </Pressable>
      </SafeAreaView>

      <View style={styles.bottom}>
        <NextStopSheet
          progress={progress}
          serving={serving}
          onServe={serveNextStop}
          onReport={() => router.push('/incident-report')}
          onFinish={finish}
          onOpenItinerary={() => router.push('/trajet/itineraire')}
          onLayout={(e) => setSheetHeight(e.nativeEvent.layout.height)}
        />
      </View>
    </View>
  );
}

function gpsLabel(status: BusLocation['status']): string {
  switch (status) {
    case 'active':
      return 'GPS actif';
    case 'pending':
      return 'GPS…';
    case 'denied':
      return 'GPS non autorisé';
    default:
      return 'GPS indisponible';
  }
}

/** Sends the bus position to the depot, at most every 30 s, while in service. */
function useShareBusPosition(service: Service | null, location: BusLocation) {
  const lastSent = useRef(0);
  const serviceId = service?.status === 'in_progress' ? service.id : null;
  const coords = location.coords;

  useEffect(() => {
    if (!serviceId || !coords) return;
    const nowMs = Date.now();
    if (nowMs - lastSent.current < POSITION_INTERVAL_MS) return;
    lastSent.current = nowMs;
    api.sendPosition(serviceId, coords).catch(() => {
      lastSent.current = 0; // retry with the next position
    });
  }, [serviceId, coords]);
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.fond },
  flex: { flex: 1 },
  top: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    paddingHorizontal: layout.screenPadding,
    paddingTop: spacing(1),
    gap: spacing(1.5),
    alignItems: 'flex-start',
  },
  banner: {
    alignSelf: 'stretch',
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing(1.5),
    padding: spacing(2),
  },
  status: { flexDirection: 'row', alignItems: 'center', gap: spacing(0.75) },
  dot: { width: 8, height: 8, borderRadius: radius.full, backgroundColor: colors.succes },
  dotOff: { backgroundColor: colors.alerte },
  elapsed: { alignItems: 'flex-end' },
  finish: {
    minHeight: layout.minTouchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing(1),
    paddingHorizontal: spacing(2),
    borderRadius: radius.full,
    backgroundColor: colors.blanc,
    borderWidth: 1,
    borderColor: colors.bordure,
  },
  pressed: { opacity: 0.8 },
  finishIcon: { width: 10, height: 10, borderRadius: 2, backgroundColor: colors.danger },
  bottom: { position: 'absolute', left: 0, right: 0, bottom: 0 },
});
