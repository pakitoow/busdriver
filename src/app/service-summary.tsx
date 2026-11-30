import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  Button,
  Card,
  ErrorView,
  Icon,
  LoadingView,
  Pill,
  Screen,
  Text,
  TextField,
} from '@/components/ui';
import { colors, layout, radius, spacing } from '@/constants/theme';
import { useApi } from '@/hooks/use-api';
import * as api from '@/services/api';
import type { ServiceReport } from '@/types/models';
import { formatDuration, formatKm, formatNumber, formatTime } from '@/utils/format';
import { showMessage } from '@/utils/dialog';

/** Maquette page 9 — Service terminé (from "Terminer le service"). */
export default function ServiceSummaryScreen() {
  const { serviceId } = useLocalSearchParams<{ serviceId: string }>();
  const {
    data: report,
    error,
    loading,
    reload,
  } = useApi(`report:${serviceId}`, () => api.getServiceReport(serviceId));
  const [odometer, setOdometer] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const endKm = Number(odometer);
  const tooLow = !!report && odometer.length > 0 && endKm < report.startOdometerKm;
  const valid = !!report && odometer.length > 0 && !tooLow;

  async function submit() {
    if (!report || !valid) return;
    setSubmitting(true);
    try {
      await api.finishService(report.serviceId, endKm);
      router.dismissTo('/');
    } catch (e) {
      setSubmitting(false);
      showMessage('Validation impossible', api.errorMessage(e));
    }
  }

  return (
    <View style={styles.root}>
      <SafeAreaView edges={['top']} style={styles.header}>
        <View style={styles.check}>
          <Icon name="check" size={32} color={colors.marine} />
        </View>
        <Text variant="screenTitle" color="blanc">
          Service terminé
        </Text>
        {report && (
          <Text color="marineTexte">
            Ligne {report.line} · {report.from} → {report.to}
          </Text>
        )}
      </SafeAreaView>

      <KeyboardAvoidingView
        style={styles.root}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <Screen
          edges={['bottom']}
          footer={
            report && (
              <Button
                title="Valider et terminer"
                icon="check"
                disabled={!valid}
                loading={submitting}
                onPress={submit}
              />
            )
          }>
          {loading && <LoadingView />}
          {!report && error && <ErrorView message={error} onRetry={reload} />}
          {report && (
            <>
              <TimesCard report={report} />
              <View style={styles.grid}>
                <Stat label="Durée" value={formatDuration(report.durationMinutes)} />
                <Stat
                  label="Arrêts desservis"
                  value={`${report.stopsServed} / ${report.stopsTotal}`}
                />
              </View>
              <View style={styles.grid}>
                <Stat label="Distance" value={formatKm(report.distanceKm)} />
                <Stat label="Signalements" value={String(report.incidentsCount)} />
              </View>
              <TextField
                label="Kilométrage de fin"
                placeholder={`Ex. ${formatNumber(report.startOdometerKm + Math.round(report.distanceKm))}`}
                unit="km"
                keyboardType="number-pad"
                returnKeyType="done"
                maxLength={9}
                value={odometer ? formatNumber(endKm) : ''}
                onChangeText={(text) => setOdometer(text.replace(/\D/g, ''))}
                error={
                  tooLow
                    ? `Doit être supérieur au départ (${formatNumber(report.startOdometerKm)} km).`
                    : undefined
                }
              />
            </>
          )}
        </Screen>
      </KeyboardAvoidingView>
    </View>
  );
}

function TimesCard({ report }: { report: ServiceReport }) {
  const delay = report.arrivalDelayMinutes;
  return (
    <Card style={styles.times}>
      <View>
        <Text variant="caption" color="texteSecondaire">
          Départ
        </Text>
        <Text variant="cardTitle">{formatTime(report.startedAt)}</Text>
      </View>
      <Icon name="arrow-right" color={colors.texteSecondaire} />
      <View style={styles.arrival}>
        <Text variant="caption" color="texteSecondaire">
          Arrivée
        </Text>
        <View style={styles.arrivalRow}>
          {delay > 0 ? (
            <Pill tone="warning" label={`+${formatDuration(delay)}`} />
          ) : (
            <Pill tone="success" label="À l’heure" />
          )}
          <Text variant="cardTitle">{formatTime(report.endedAt)}</Text>
        </View>
      </View>
    </Card>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <Card style={styles.stat}>
      <Text variant="small" color="texteSecondaire">
        {label}
      </Text>
      <Text variant="cardTitle">{value}</Text>
    </Card>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.fond },
  header: {
    alignItems: 'center',
    gap: spacing(1),
    paddingHorizontal: layout.screenPadding,
    paddingBottom: spacing(3),
    backgroundColor: colors.marine,
  },
  check: {
    width: 64,
    height: 64,
    marginTop: spacing(3),
    marginBottom: spacing(1),
    borderRadius: radius.full,
    backgroundColor: colors.ambre,
    alignItems: 'center',
    justifyContent: 'center',
  },
  times: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  arrival: { alignItems: 'flex-end' },
  arrivalRow: { flexDirection: 'row', alignItems: 'center', gap: spacing(1) },
  grid: { flexDirection: 'row', gap: spacing(1.5) },
  stat: { flex: 1, gap: spacing(0.5) },
});
