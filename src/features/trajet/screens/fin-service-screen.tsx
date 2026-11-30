import { router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import Animated, {
  FadeIn,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/ui/app-text';
import { Icon } from '@/components/ui/symbol-icon';
import { Pressable3D, triggerHaptic } from '@/components/ui/pressable-3d';
import { shadows } from '@/components/ui/shadows';
import { colors, fonts, radius, spacing } from '@/constants/theme';

import { LINE } from '../data/line-7';
import { useTrip } from '../trip-context';
import { formatClock, formatKm, formatThousands } from '../utils/format';

export function FinServiceScreen() {
  const trip = useTrip();
  const insets = useSafeAreaInsets();
  const [summary] = useState(trip.getSummary);
  const [mileage, setMileage] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<'idle' | 'sending' | 'done'>('idle');

  useEffect(() => {
    const id = setTimeout(() => triggerHaptic('success'), 300);
    return () => clearTimeout(id);
  }, []);

  const submit = () => {
    if (status !== 'idle') return;
    if (mileage.length < 3) {
      setError('Saisissez le kilométrage affiché au compteur.');
      triggerHaptic('medium');
      return;
    }
    setError(null);
    setStatus('sending');
    // TODO(api): envoyer la clôture du service + kilométrage.
    setTimeout(() => {
      setStatus('done');
      triggerHaptic('success');
      setTimeout(() => {
        router.dismissTo('/');
        trip.resetTrip();
      }, 900);
    }, 700);
  };

  const late = summary.delayMin > 0;

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}>
        <LinearGradient
          colors={[colors.marine, '#173A63']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[styles.hero, { paddingTop: insets.top + spacing(4) }]}>
          <Animated.View entering={FadeIn.duration(300)} style={styles.badgeArea}>
            <View style={[styles.badge, shadows.amber]}>
              <Icon name="check" size={36} color={colors.marine} bold />
            </View>
          </Animated.View>
          <Animated.View entering={FadeIn.duration(300)} style={styles.heroText}>
            <AppText variant="display" color={colors.blanc}>
              Service terminé
            </AppText>
            <AppText color="#FFFFFFB3">
              Ligne {LINE.number} · {LINE.origin} → {LINE.destination}
            </AppText>
          </Animated.View>
        </LinearGradient>

        <View style={styles.body}>
          <Animated.View entering={FadeIn.duration(300)} style={[styles.card, styles.timesCard]}>
            <View>
              <AppText variant="overline" color={colors.texteSecondaire}>
                Départ
              </AppText>
              <AppText variant="number">{formatClock(summary.departureMin)}</AppText>
            </View>
            <Icon name="arrowRight" size={20} color={colors.texteSecondaire} />
            <View style={styles.alignEnd}>
              <AppText variant="overline" color={colors.texteSecondaire}>
                Arrivée
              </AppText>
              <View style={styles.arrivalRow}>
                {summary.delayMin !== 0 ? (
                  <View
                    style={[
                      styles.delayPill,
                      { backgroundColor: late ? colors.alerteFond : colors.succesFond },
                    ]}>
                    <AppText
                      variant="caption"
                      color={late ? colors.alerte : colors.succes}
                      style={styles.bold}>
                      {late ? '+' : '−'}
                      {Math.abs(summary.delayMin)} min
                    </AppText>
                  </View>
                ) : null}
                <AppText variant="number">{formatClock(summary.arrivalMin)}</AppText>
              </View>
            </View>
          </Animated.View>

          <Animated.View entering={FadeIn.duration(300)} style={styles.grid}>
            <StatCard label="Durée" value={`${Math.round(summary.durationMin)} min`} />
            <StatCard
              label="Arrêts desservis"
              value={`${Math.round(summary.servedCount)} / ${summary.totalStops}`}
            />
            <StatCard label="Distance" value={`${formatKm(summary.distanceKm)} km`} />
            <StatCard label="Signalements" value={`${Math.round(summary.reports)}`} />
          </Animated.View>

          <Animated.View entering={FadeIn.duration(300)} style={styles.mileage}>
            <AppText variant="bodyBold">Kilométrage de fin</AppText>
            <MileageInput
              value={mileage}
              error={!!error}
              onChange={(digits) => {
                setMileage(digits);
                if (error) setError(null);
              }}
              onSubmit={submit}
            />
            {error ? (
              <Animated.View entering={FadeIn.duration(200)}>
                <AppText variant="caption" color={colors.danger}>
                  {error}
                </AppText>
              </Animated.View>
            ) : null}
          </Animated.View>
        </View>
      </ScrollView>

      <Animated.View
        entering={FadeIn.duration(300)}
        style={[styles.footer, { paddingBottom: insets.bottom + spacing(2) }]}>
        <Pressable3D
          style={[
            styles.submit,
            shadows.amber,
            status === 'done' && { backgroundColor: colors.succes },
          ]}
          haptic="medium"
          onPress={submit}
          accessibilityRole="button">
          {status === 'done' ? (
            <Animated.View entering={FadeIn.duration(200)} style={styles.submitInner}>
              <Icon name="check" size={20} color={colors.blanc} bold />
              <AppText variant="bodyBold" color={colors.blanc}>
                Service clôturé
              </AppText>
            </Animated.View>
          ) : (
            <View style={styles.submitInner}>
              <Icon name="check" size={20} color={colors.marine} bold />
              <AppText variant="bodyBold">
                {status === 'sending' ? 'Envoi…' : 'Valider et terminer'}
              </AppText>
            </View>
          )}
        </Pressable3D>
      </Animated.View>
    </KeyboardAvoidingView>
  );
}

// --- Cartes de statistiques ----------------------------------------------------

function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <View style={[styles.card, styles.stat]}>
      <AppText variant="caption" color={colors.texteSecondaire}>
        {label}
      </AppText>
      <AppText variant="number">{value}</AppText>
    </View>
  );
}

// --- Saisie du kilométrage -----------------------------------------------------

function MileageInput({
  value,
  error,
  onChange,
  onSubmit,
}: {
  value: string;
  error: boolean;
  onChange: (digits: string) => void;
  onSubmit: () => void;
}) {
  const [focused, setFocused] = useState(false);
  const focus = useSharedValue(0);
  useEffect(() => {
    focus.value = withTiming(focused ? 1 : 0, { duration: 180 });
  }, [focused, focus]);

  const ringStyle = useAnimatedStyle(() => ({ opacity: focus.value }));

  return (
    <View>
      <Animated.View pointerEvents="none" style={[styles.inputRing, ringStyle]} />
      <View style={[styles.inputBox, error && { borderColor: colors.danger }]}>
        <TextInput
          value={formatThousands(value)}
          onChangeText={(text) => onChange(text.replace(/\D/g, '').slice(0, 7))}
          placeholder="Ex. 184 538"
          placeholderTextColor={colors.texteSecondaire}
          keyboardType="number-pad"
          returnKeyType="done"
          onSubmitEditing={onSubmit}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          style={styles.input}
          accessibilityLabel="Kilométrage de fin en kilomètres"
        />
        <AppText variant="bodyBold" color={colors.texteSecondaire}>
          km
        </AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.fond },
  scroll: { paddingBottom: spacing(4) },
  hero: {
    alignItems: 'center',
    paddingBottom: spacing(4),
    paddingHorizontal: spacing(3),
    gap: spacing(2),
  },
  heroText: { alignItems: 'center', gap: 4 },
  badgeArea: { width: 84, height: 84, alignItems: 'center', justifyContent: 'center' },
  badge: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: colors.ambre,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: { padding: spacing(2), gap: spacing(1.5) },
  card: {
    backgroundColor: colors.blanc,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.bordure,
    padding: spacing(2),
  },
  timesCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  alignEnd: { alignItems: 'flex-end' },
  arrivalRow: { flexDirection: 'row', alignItems: 'center', gap: spacing(1) },
  delayPill: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 999 },
  bold: { fontFamily: fonts.bold },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing(1.5) },
  stat: { flexGrow: 1, flexBasis: '45%', gap: 4 },
  mileage: { gap: spacing(1), marginTop: spacing(1) },
  inputRing: {
    position: 'absolute',
    left: -4,
    right: -4,
    top: -4,
    bottom: -4,
    borderRadius: radius.md + 4,
    borderWidth: 3,
    borderColor: `${colors.ambre}66`,
  },
  inputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.blanc,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.bordure,
    paddingHorizontal: spacing(2),
    height: 56,
  },
  input: {
    flex: 1,
    height: '100%',
    fontFamily: fonts.bold,
    fontSize: 17,
    color: colors.marine,
  },
  footer: {
    paddingHorizontal: spacing(2),
    paddingTop: spacing(1.5),
    backgroundColor: colors.fond,
  },
  submit: {
    height: 58,
    borderRadius: radius.md,
    backgroundColor: colors.ambre,
    alignItems: 'center',
    justifyContent: 'center',
  },
  submitInner: { flexDirection: 'row', alignItems: 'center', gap: spacing(1) },
});
