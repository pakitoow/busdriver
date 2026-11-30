import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, StyleSheet, View } from 'react-native';

import { CHECK_ITEMS, Checklist, FUEL_OPTIONS } from '@/components/vehicle/checklist';
import {
  Button,
  ErrorView,
  LoadingView,
  ProgressBar,
  Screen,
  ScreenHeader,
  SegmentedControl,
  Text,
  TextField,
} from '@/components/ui';
import { spacing } from '@/constants/theme';
import { useApi } from '@/hooks/use-api';
import * as api from '@/services/api';
import type { FuelLevel, VehicleCheckItem } from '@/types/models';
import { formatNumber } from '@/utils/format';
import { showMessage } from '@/utils/dialog';

/** Maquette page 6 — Vérification du véhicule (from "Démarrer le service"). */
export default function VehicleCheckScreen() {
  const { serviceId } = useLocalSearchParams<{ serviceId: string }>();
  const {
    data: service,
    error,
    loading,
    reload,
  } = useApi(`service:${serviceId}`, () => api.getService(serviceId));

  const [checked, setChecked] = useState<Set<VehicleCheckItem>>(new Set());
  const [odometer, setOdometer] = useState('');
  const [fuel, setFuel] = useState<FuelLevel>();
  const [submitting, setSubmitting] = useState(false);

  const remaining = CHECK_ITEMS.length - checked.size;
  const odometerKm = Number(odometer.replace(/\D/g, ''));
  const odometerValid = odometer.length > 0 && Number.isInteger(odometerKm) && odometerKm > 0;

  function toggle(item: VehicleCheckItem) {
    setChecked((prev) => {
      const next = new Set(prev);
      if (next.has(item)) next.delete(item);
      else next.add(item);
      return next;
    });
  }

  async function submit() {
    if (!service || !fuel) return;
    setSubmitting(true);
    try {
      await api.submitVehicleCheck(service.id, {
        checkedItems: [...checked],
        odometerKm,
        fuelLevel: fuel,
      });
      await api.startService(service.id);
      router.dismissTo('/trajet');
    } catch (e) {
      setSubmitting(false);
      showMessage('Départ impossible', api.errorMessage(e));
    }
  }

  const buttonTitle =
    remaining > 0
      ? `Encore ${remaining} point${remaining > 1 ? 's' : ''} à vérifier`
      : !odometerValid
        ? 'Indiquez le kilométrage'
        : !fuel
          ? 'Indiquez le niveau de carburant'
          : 'Démarrer le trajet';
  const ready = remaining === 0 && odometerValid && !!fuel;

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Screen
        footer={
          service && (
            <Button
              title={buttonTitle}
              icon={ready ? 'play' : undefined}
              disabled={!ready}
              loading={submitting}
              onPress={submit}
            />
          )
        }>
        <ScreenHeader
          title="Vérification du véhicule"
          subtitle={service ? `Bus n° ${service.busNumber} · avant le départ` : undefined}
          showBack
        />

        {loading && <LoadingView />}
        {!service && error && <ErrorView message={error} onRetry={reload} />}

        {service && (
          <>
            <View style={styles.progress}>
              <View style={styles.progressLabels}>
                <Text variant="label">
                  {checked.size} sur {CHECK_ITEMS.length} vérifiés
                </Text>
                <Text variant="label" color="texteSecondaire">
                  {Math.round((checked.size / CHECK_ITEMS.length) * 100)}%
                </Text>
              </View>
              <ProgressBar value={checked.size / CHECK_ITEMS.length} />
            </View>

            <Checklist checked={checked} onToggle={toggle} />

            <TextField
              label="Kilométrage au compteur"
              placeholder="Ex. 184 520"
              unit="km"
              keyboardType="number-pad"
              returnKeyType="done"
              maxLength={9}
              value={odometer ? formatNumber(odometerKm) : ''}
              onChangeText={(text) => setOdometer(text.replace(/\D/g, ''))}
            />

            <View style={styles.section}>
              <Text variant="label">Niveau de carburant</Text>
              <SegmentedControl options={FUEL_OPTIONS} value={fuel} onChange={setFuel} />
            </View>
          </>
        )}
      </Screen>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  progress: { gap: spacing(1) },
  progressLabels: { flexDirection: 'row', justifyContent: 'space-between' },
  section: { gap: spacing(1) },
});
