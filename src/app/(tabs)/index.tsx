import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { ZoomIn, ZoomOut } from 'react-native-reanimated';

import { QuickAction } from '@/components/services/quick-action';
import { TodayServiceCard } from '@/components/services/today-service-card';
import { UpcomingServiceRow } from '@/components/services/upcoming-service-row';
import {
  Avatar,
  Card,
  EmptyView,
  ErrorView,
  LoadingView,
  RoundIconButton,
  Screen,
  Text,
} from '@/components/ui';
import { colors, radius, spacing } from '@/constants/theme';
import { useApi } from '@/hooks/use-api';
import { useStartService } from '@/hooks/use-start-service';
import { useDriver } from '@/providers/session-provider';
import { useUnread } from '@/providers/unread-provider';
import * as api from '@/services/api';
import type { Service } from '@/types/models';
import { formatLongDate, toDayKey } from '@/utils/format';
import { callNumber } from '@/utils/phone';

/** Maquette page 4 — Accueil. */
export default function HomeScreen() {
  const driver = useDriver();
  const unread = useUnread();
  const today = toDayKey(new Date());
  const { start, starting } = useStartService();

  const { data, error, loading, refreshing, reload } = useApi(`home:${today}`, async () => {
    const [current, services] = await Promise.all([
      api.getCurrentService(),
      api.getServices(today),
    ]);
    return { current, services };
  });

  // The service to show: the one in progress, else the next one not done today.
  const remaining = data?.services.filter((s) => s.status === 'planned') ?? [];
  const todayService: Service | undefined = data?.current ?? remaining[0];
  const upcoming = remaining.filter((s) => s.id !== todayService?.id);

  return (
    <Screen
      edges={['top']}
      onRefresh={reload}
      refreshing={refreshing}
      compactTitle={`Bonjour, ${driver.firstName}`}
      header={
        <View style={styles.header}>
          <Avatar firstName={driver.firstName} lastName={driver.lastName} />
          <View style={styles.flex}>
            <Text variant="cardTitle" accessibilityRole="header">
              Bonjour, {driver.firstName}
            </Text>
            <Text variant="small" color="texteSecondaire">
              {formatLongDate(new Date())}
            </Text>
          </View>
          <View>
            <RoundIconButton
              icon="bell"
              accessibilityLabel={
                unread.count > 0 ? `${unread.count} message(s) non lu(s)` : 'Messages du dépôt'
              }
              onPress={() => router.navigate('/messages')}
            />
            {unread.count > 0 && (
              <Animated.View
                entering={ZoomIn.springify().damping(12)}
                exiting={ZoomOut.duration(120)}
                style={styles.bellDot}
              />
            )}
          </View>
        </View>
      }>
      {loading && <LoadingView />}
      {!data && error && <ErrorView message={error} onRetry={reload} />}

      {data &&
        (todayService ? (
          <TodayServiceCard
            service={todayService}
            starting={starting}
            onStart={() => start(todayService)}
          />
        ) : (
          <Card>
            <EmptyView
              icon="sun"
              title="Plus de service aujourd’hui"
              message="Consultez le planning pour vos prochains services."
              actionTitle="Voir le planning"
              onAction={() => router.navigate('/planning')}
            />
          </Card>
        ))}

      <View style={styles.actions}>
        <QuickAction
          icon="alert-triangle"
          label="Signaler un incident"
          tone="ambreFond"
          onPress={() => router.push('/incident-report')}
        />
        <QuickAction
          icon="phone"
          label="Appeler le dépôt"
          tone="marineFond"
          onPress={() => callNumber(driver.depot.phone)}
        />
      </View>

      {upcoming.length > 0 && (
        <>
          <View style={styles.sectionHeader}>
            <Text variant="cardTitle">Prochains services</Text>
            <Pressable
              accessibilityRole="link"
              hitSlop={12}
              onPress={() => router.navigate('/planning')}>
              <Text variant="label" style={styles.link}>
                Voir le planning
              </Text>
            </Pressable>
          </View>
          <Card padded={false}>
            {upcoming.map((service, index) => (
              <UpcomingServiceRow
                key={service.id}
                service={service}
                separator={index > 0}
                onPress={() =>
                  router.push({ pathname: '/service/[id]', params: { id: service.id } })
                }
              />
            ))}
          </Card>
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing(1.5) },
  flex: { flex: 1 },
  bellDot: {
    position: 'absolute',
    top: 10,
    right: 12,
    width: 10,
    height: 10,
    borderRadius: radius.full,
    backgroundColor: colors.ambre,
    borderWidth: 2,
    borderColor: colors.blanc,
  },
  actions: { flexDirection: 'row', gap: spacing(1.5) },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing(1),
  },
  link: { textDecorationLine: 'underline' },
});
