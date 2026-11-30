import { router } from 'expo-router';

import { ServiceChips, StopTimeline } from '@/components/trip/stop-timeline';
import { EmptyView, ErrorView, LoadingView, Screen, ScreenHeader } from '@/components/ui';
import { useApi } from '@/hooks/use-api';
import { useNow } from '@/hooks/use-now';
import * as api from '@/services/api';
import { computeTripProgress } from '@/utils/trip';

/** Maquette page 8 — Itinéraire du service en cours. */
export default function ItineraireScreen() {
  const now = useNow();
  const { data, error, loading, refreshing, reload } = useApi('itineraire', async () => {
    const service = await api.getCurrentService();
    return { service, stops: service ? await api.getStops(service.id) : [] };
  });

  const service = data?.service;
  const progress = data ? computeTripProgress(data.stops, now) : undefined;

  return (
    <Screen edges={['top']} onRefresh={reload} refreshing={refreshing}>
      <ScreenHeader
        title="Itinéraire"
        subtitle={service ? `Ligne ${service.line} · vers ${service.to}` : undefined}
        showBack
      />
      {loading && <LoadingView />}
      {!data && error && <ErrorView message={error} onRetry={reload} />}
      {data && !service && (
        <EmptyView
          icon="map"
          title="Aucun service en cours"
          message="L’itinéraire s’affiche quand un service est démarré."
          actionTitle="Retour à l’accueil"
          onAction={() => router.navigate('/')}
        />
      )}
      {service && data && (
        <>
          <ServiceChips service={service} />
          <StopTimeline stops={data.stops} progress={progress} />
        </>
      )}
    </Screen>
  );
}
