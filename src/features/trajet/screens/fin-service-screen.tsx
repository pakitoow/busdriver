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
  Easing,
  FadeIn,
  FadeInDown,
  FlipInEasyX,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/ui/app-text';
import { Icon } from '@/components/ui/icon';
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
  const shake = useSharedValue(0);

  const submit = () => {
    if (status !== 'idle') return;
    if (mileage.length < 3) {
      setError('Saisissez le kilométrage affiché au compteur.');
      triggerHaptic('medium');
      shake.value = withSequence(
        withTiming(-10, { duration: 50 }),
        withRepeat(withTiming(10, { duration: 90 }), 3, true),
        withSpring(0),
      );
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
          <SuccessBadge />
          <Animated.View entering={FadeInDown.delay(450).springify()} style={styles.heroText}>
            <AppText variant="display" color={colors.blanc}>
              Service terminé
            </AppText>
            <AppText color="#FFFFFFB3">
              Ligne {LINE.number} · {LINE.origin} → {LINE.destination}
            </AppText>
          </Animated.View>
        </LinearGradient>

        <View style={styles.body}>
          <Animated.View entering={FlipInEasyX.delay(550).duration(600)} style={[styles.card, styles.timesCard]}>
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
                  <View style={[styles.delayPill, { backgroundColor: late ? colors.alerteFond : colors.succesFond }]}>
                    <AppText variant="caption" color={late ? colors.alerte : colors.succes} style={styles.bold}>
                      {late ? '+' : '−'}
                      {Math.abs(summary.delayMin)} min
                    </AppText>
                  </View>
                ) : null}
                <AppText variant="number">{formatClock(summary.arrivalMin)}</AppText>
              </View>
            </View>
          </Animated.View>

          <View style={styles.grid}>
            <StatCard index={0} label="Durée" value={summary.durationMin} format={(v) => `${Math.round(v)} min`} />
            <StatCard
              index={1}
              label="Arrêts desservis"
              value={summary.servedCount}
              format={(v) => `${Math.round(v)} / ${summary.totalStops}`}
            />
            <StatCard index={2} label="Distance" value={summary.distanceKm} format={(v) => `${formatKm(v)} km`} />
            <StatCard index={3} label="Signalements" value={summary.reports} format={(v) => `${Math.round(v)}`} />
          </View>

          <Animated.View entering={FadeInDown.delay(1000).springify()} style={styles.mileage}>
            <AppText variant="bodyBold">Kilométrage de fin</AppText>
            <MileageInput
              value={mileage}
              shake={shake}
              error={!!error}
              onChange={(digits) => {
                setMileage(digits);
                if (error) setError(null);
              }}
              onSubmit={submit}
            />
            {error ? (
              <Animated.View entering={FadeIn}>
                <AppText variant="caption" color={colors.danger}>
                  {error}
                </AppText>
              </Animated.View>
            ) : null}
          </Animated.View>
        </View>
      </ScrollView>

      <Animated.View
        entering={FadeInDown.delay(1100).springify()}
        style={[styles.footer, { paddingBottom: insets.bottom + spacing(2) }]}>
        <Pressable3D
          style={[styles.submit, shadows.amber, status === 'done' && { backgroundColor: colors.succes }]}
          haptic="medium"
          onPress={submit}
          accessibilityRole="button">
          {status === 'done' ? (
            <Animated.View entering={FlipInEasyX} style={styles.submitInner}>
              <Icon name="check" size={20} color={colors.blanc} bold />
              <AppText variant="bodyBold" color={colors.blanc}>
                Service clôturé
              </AppText>
            </Animated.View>
          ) : (
            <View style={styles.submitInner}>
              <Icon name="check" size={20} color={colors.marine} bold />
              <AppText variant="bodyBold">{status === 'sending' ? 'Envoi…' : 'Valider et terminer'}</AppText>
            </View>
          )}
        </Pressable3D>
      </Animated.View>
    </KeyboardAvoidingView>
  );
}

// --- Badge de succès : flip 3D + onde de choc + confettis ---------------------

const CONFETTI = Array.from({ length: 14 }, (_, i) => ({
  angle: (i / 14) * Math.PI * 2 + (i % 2 ? 0.2 : 0),
  distance: 70 + (i % 3) * 18,
  color: i % 3 === 0 ? colors.blanc : colors.ambre,
  size: 6 + (i % 2) * 3,
}));

function SuccessBadge() {
  const flip = useSharedValue(0);
  const wave = useSharedValue(0);
  const burst = useSharedValue(0);
  const float = useSharedValue(0);

  useEffect(() => {
    flip.value = withDelay(100, withSpring(1, { damping: 11, stiffness: 90 }));
    wave.value = withDelay(350, withRepeat(withTiming(1, { duration: 1600, easing: Easing.out(Easing.cubic) }), 3));
    burst.value = withDelay(300, withTiming(1, { duration: 1100, easing: Easing.out(Easing.cubic) }));
    float.value = withDelay(
      1200,
      withRepeat(withTiming(1, { duration: 2200, easing: Easing.inOut(Easing.sin) }), -1, true),
    );
    const id = setTimeout(() => triggerHaptic('success'), 450);
    return () => clearTimeout(id);
  }, [flip, wave, burst, float]);

  const badgeStyle = useAnimatedStyle(() => ({
    transform: [
      { perspective: 600 },
      { translateY: float.value * -4 },
      { rotateY: `${(1 - flip.value) * 180}deg` },
      { rotateX: `${float.value * 8 - 4}deg` },
      { scale: 0.4 + flip.value * 0.6 },
    ],
  }));
  const waveStyle = useAnimatedStyle(() => ({
    opacity: 0.5 * (1 - wave.value),
    transform: [{ scale: 1 + wave.value * 1.2 }],
  }));

  return (
    <View style={styles.badgeArea}>
      <Animated.View style={[styles.badge, styles.wave, waveStyle]} />
      {CONFETTI.map((c, i) => (
        <Confetto key={i} {...c} progress={burst} />
      ))}
      <Animated.View style={[styles.badge, shadows.amber, badgeStyle]}>
        <Icon name="check" size={36} color={colors.marine} bold />
      </Animated.View>
    </View>
  );
}

function Confetto({
  angle,
  distance,
  color,
  size,
  progress,
}: {
  angle: number;
  distance: number;
  color: string;
  size: number;
  progress: SharedValue<number>;
}) {
  const style = useAnimatedStyle(() => {
    const p = progress.value;
    return {
      opacity: p === 0 ? 0 : 1 - p,
      transform: [
        { translateX: Math.cos(angle) * distance * p },
        { translateY: Math.sin(angle) * distance * p + p * p * 30 },
        { rotate: `${p * 540}deg` },
        { scale: 1 - p * 0.4 },
      ],
    };
  });
  return (
    <Animated.View
      style={[styles.confetto, { width: size, height: size * 1.6, backgroundColor: color }, style]}
    />
  );
}

// --- Cartes de statistiques avec compteur animé ------------------------------

function useCountUp(target: number, delay: number, duration = 900) {
  const [value, setValue] = useState(0);
  useEffect(() => {
    let frame = 0;
    let start = 0;
    const tick = (t: number) => {
      if (!start) start = t;
      const k = Math.min(1, (t - start) / duration);
      setValue(target * (1 - Math.pow(1 - k, 3)));
      if (k < 1) frame = requestAnimationFrame(tick);
    };
    const id = setTimeout(() => (frame = requestAnimationFrame(tick)), delay);
    return () => {
      clearTimeout(id);
      cancelAnimationFrame(frame);
    };
  }, [target, delay, duration]);
  return value;
}

function StatCard({
  index,
  label,
  value,
  format,
}: {
  index: number;
  label: string;
  value: number;
  format: (v: number) => string;
}) {
  const delay = 650 + index * 90;
  const animated = useCountUp(value, delay + 150);
  return (
    <Animated.View entering={FlipInEasyX.delay(delay).duration(600)} style={[styles.card, styles.stat]}>
      <AppText variant="caption" color={colors.texteSecondaire}>
        {label}
      </AppText>
      <AppText variant="number">{format(animated)}</AppText>
    </Animated.View>
  );
}

// --- Saisie du kilométrage -----------------------------------------------------

function MileageInput({
  value,
  error,
  shake,
  onChange,
  onSubmit,
}: {
  value: string;
  error: boolean;
  shake: SharedValue<number>;
  onChange: (digits: string) => void;
  onSubmit: () => void;
}) {
  const [focused, setFocused] = useState(false);
  const focus = useSharedValue(0);
  useEffect(() => {
    focus.value = withTiming(focused ? 1 : 0, { duration: 180 });
  }, [focused, focus]);

  const shakeStyle = useAnimatedStyle(() => ({ transform: [{ translateX: shake.value }] }));
  const ringStyle = useAnimatedStyle(() => ({
    opacity: focus.value,
    transform: [{ scale: 1 + (1 - focus.value) * 0.03 }],
  }));

  return (
    <Animated.View style={shakeStyle}>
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
    </Animated.View>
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
    position: 'absolute',
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: colors.ambre,
    alignItems: 'center',
    justifyContent: 'center',
  },
  wave: { backgroundColor: 'transparent', borderWidth: 2, borderColor: colors.ambre },
  confetto: { position: 'absolute', borderRadius: 2 },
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
