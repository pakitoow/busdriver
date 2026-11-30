import { router } from 'expo-router';
import { useState } from 'react';
import { Platform, RefreshControl, ScrollView, StyleSheet, Switch, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { SettingsRow, SettingsValue } from '@/components/profile/settings-row';
import { Avatar, Card, ErrorView, LoadingView, Pill, Text } from '@/components/ui';
import { colors, layout, spacing } from '@/constants/theme';
import { useApi } from '@/hooks/use-api';
import { useDriver, useSession } from '@/providers/session-provider';
import * as api from '@/services/api';
import type { WorkDaySummary } from '@/types/models';
import { formatDuration, formatShortDate, fromDayKey } from '@/utils/format';
import { chooseAction, confirmAction, showMessage } from '@/utils/dialog';
import { callNumber } from '@/utils/phone';

/** react-native-web colours the "on" thumb with its own prop (teal by default). */
const WEB_SWITCH_PROPS =
  Platform.OS === 'web' ? ({ activeThumbColor: colors.ambre } as object) : {};

/** Maquette page 3 — Profil. */
export default function ProfilScreen() {
  const driver = useDriver();
  const { signOut, setDriver } = useSession();
  const [savingNotifications, setSavingNotifications] = useState(false);

  const { data, error, loading, refreshing, reload } = useApi('profil', async () => {
    const [history, incidents] = await Promise.all([api.getWorkHistory(3), api.getIncidents()]);
    return { history, openIncidents: incidents.filter((i) => i.status === 'open').length };
  });

  async function toggleNotifications(enabled: boolean) {
    const previous = driver;
    setDriver({ ...driver, notificationsEnabled: enabled }); // optimistic
    setSavingNotifications(true);
    try {
      setDriver(await api.updateSettings({ notificationsEnabled: enabled }));
    } catch (e) {
      setDriver(previous);
      showMessage('Enregistrement impossible', api.errorMessage(e));
    } finally {
      setSavingNotifications(false);
    }
  }

  function showHelp() {
    chooseAction('Aide et assistance', `${driver.depot.name} · régulation joignable 24 h/24.`, [
      { text: 'Appeler le dépôt', onPress: () => void callNumber(driver.depot.phone) },
      { text: 'Écrire au dépôt', onPress: () => router.navigate('/messages') },
    ]);
  }

  async function confirmSignOut() {
    const ok = await confirmAction({
      title: 'Se déconnecter ?',
      message: 'Vous devrez saisir à nouveau votre mot de passe.',
      confirmText: 'Se déconnecter',
      destructive: true,
    });
    if (ok) await signOut();
  }

  return (
    <View style={styles.root}>
      <SafeAreaView edges={['top']} style={styles.header}>
        <Avatar firstName={driver.firstName} lastName={driver.lastName} size="lg" />
        <View style={styles.flex}>
          <Text variant="cardTitle" color="blanc">
            {driver.firstName} {driver.lastName}
          </Text>
          <Text variant="small" color="marineTexte">
            Matricule {driver.matricule} · {driver.depot.name}
          </Text>
        </View>
      </SafeAreaView>

      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={reload} tintColor={colors.marine} />
        }>
        <Text variant="cardTitle">Historique récent</Text>
        {loading && <LoadingView />}
        {!data && error && <ErrorView message={error} onRetry={reload} />}
        {data && (
          <Card padded={false}>
            {data.history.length === 0 ? (
              <Text color="texteSecondaire" style={styles.empty}>
                Aucun service terminé pour l’instant.
              </Text>
            ) : (
              data.history.map((day, index) => (
                <HistoryRow key={day.date} day={day} separator={index > 0} />
              ))
            )}
          </Card>
        )}

        <Text variant="cardTitle">Paramètres</Text>
        <Card padded={false}>
          <SettingsRow
            icon="bell"
            label="Notifications"
            chevron={false}
            right={
              <Switch
                accessibilityLabel="Notifications"
                value={driver.notificationsEnabled}
                disabled={savingNotifications}
                onValueChange={toggleNotifications}
                trackColor={{ true: colors.marine, false: colors.bordure }}
                thumbColor={driver.notificationsEnabled ? colors.ambre : colors.blanc}
                {...WEB_SWITCH_PROPS}
              />
            }
          />
          <SettingsRow
            separator
            icon="alert-triangle"
            label="Mes signalements"
            onPress={() => router.push('/profil/signalements')}
            right={
              data && data.openIncidents > 0 ? (
                <Pill tone="warning" label={`${data.openIncidents} en cours`} />
              ) : undefined
            }
          />
          <SettingsRow
            separator
            icon="globe"
            label="Langue"
            right={<SettingsValue>Français</SettingsValue>}
            onPress={() =>
              showMessage('Langue', 'BusDriver est disponible en français uniquement.')
            }
          />
          <SettingsRow separator icon="help-circle" label="Aide et assistance" onPress={showHelp} />
          <SettingsRow
            separator
            danger
            icon="log-out"
            label="Se déconnecter"
            onPress={confirmSignOut}
          />
        </Card>
      </ScrollView>
    </View>
  );
}

function HistoryRow({ day, separator }: { day: WorkDaySummary; separator: boolean }) {
  return (
    <View style={[styles.historyRow, separator && styles.separator]}>
      <View style={styles.flex}>
        <Text variant="label">
          {formatShortDate(fromDayKey(day.date))} · Ligne {day.line}
        </Text>
        <Text variant="small" color="texteSecondaire">
          {day.servicesCount} service{day.servicesCount > 1 ? 's' : ''} ·{' '}
          {formatDuration(day.drivingMinutes)}
        </Text>
      </View>
      <Pill tone="success" label="Terminé" />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.fond },
  flex: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing(2),
    paddingHorizontal: layout.screenPadding,
    paddingTop: spacing(3),
    paddingBottom: spacing(3),
    backgroundColor: colors.marine,
  },
  content: {
    padding: layout.screenPadding,
    gap: spacing(1.5),
  },
  empty: { padding: spacing(2) },
  historyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing(1.5),
    padding: spacing(2),
  },
  separator: { borderTopWidth: 1, borderTopColor: colors.bordure },
});
