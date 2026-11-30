import { useLocalSearchParams } from 'expo-router';

import { ServiceChips, StopTimeline } from '@/components/trip/stop-timeline';
import { Button, ErrorView, LoadingView, Screen, ScreenHeader } from '@/components/ui';
import { useApi } from '@/hooks/use-api';
import { useStartService } from '@/hooks/use-start-service';
import * as api from '@/services/api';
import { formatLongDate, formatTime, isSameDay } from '@/utils/format';

/** Detail of a planned service (from Accueil or Planning): schedule of its stops. */
export default function ServiceDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { start, starting } = useStartService();

  const { data, error, loading, reload } = useApi(`service:${id}`, async () => {
    const [service, stops] = await Promise.all([api.getService(id), api.getStops(id)]);
    return { service, stops };
  });

  const service = data?.service;
  const canStart =
    service && service.status !== 'done' && isSameDay(service.departureAt, new Date());

  return (
    <Screen
      footer={
        canStart ? (
          <Button
            title={service.status === 'in_progress' ? 'Reprendre le trajet' : 'Démarrer le service'}
            icon={service.status === 'in_progress' ? 'navigation' : 'play'}
            loading={starting}
            onPress={() => start(service)}
          />
        ) : undefined
      }>
      <ScreenHeader
        title={service ? `Ligne ${service.line} · vers ${service.to}` : 'Service'}
        subtitle={
          service
            ? `${formatLongDate(service.departureAt)} · ${formatTime(service.departureAt)} – ${formatTime(service.arrivalAt)}`
            : undefined
        }
        showBack
      />
      {loading && <LoadingView />}
      {!data && error && <ErrorView message={error} onRetry={reload} />}
      {data && (
        <>
          <ServiceChips service={data.service} />
          <StopTimeline stops={data.stops} />
        </>
      )}
    </Screen>
  );
}
