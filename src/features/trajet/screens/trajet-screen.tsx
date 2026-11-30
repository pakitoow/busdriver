import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/ui/app-text';
import { Icon } from '@/components/ui/symbol-icon';
import { Pressable3D } from '@/components/ui/pressable-3d';
import { shadows } from '@/components/ui/shadows';
import { colors, radius, spacing } from '@/constants/theme';

import { LiveMap, useMapCamera } from '../components/map/live-map';
import { NextStopSheet } from '../components/next-stop-sheet';
import { ReportSheet } from '../components/report-sheet';
import { TripHeaderCard } from '../components/trip-header-card';
import { useTrip } from '../trip-context';

export function TrajetScreen() {
  const trip = useTrip();
  const insets = useSafeAreaInsets();
  const { camera, recenter, setTilted } = useMapCamera();

  const [tilted, setTiltedState] = useState(false);
  const [sheetHeight, setSheetHeight] = useState(320);
  const [sheetExpanded, setSheetExpanded] = useState(false);
  const [topHeight, setTopHeight] = useState(150);
  const [reportOpen, setReportOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(null), 2400);
    return () => clearTimeout(id);
  }, [toast]);

  const goToSummary = () => {
    if (trip.phase !== 'ended') trip.endService();
    router.push('/fin-service');
  };

  return (
    <View style={styles.container}>
      <LiveMap
        progress={trip.progress}
        camera={camera}
        nextStopIndex={trip.nextStopIndex + (trip.phase === 'done' ? 1 : 0)}
        topInset={topHeight}
        bottomInset={sheetHeight}
      />

      <View
        pointerEvents="box-none"
        style={[styles.top, { paddingTop: insets.top + spacing(1.5) }]}
        onLayout={(e) => setTopHeight(e.nativeEvent.layout.height)}>
        <TripHeaderCard elapsedMin={trip.elapsedMin} gpsLive={trip.phase !== 'ended'} />

        {trip.phase !== 'ended' ? (
          <Animated.View entering={FadeIn.duration(250)} style={styles.endWrap}>
            <Pressable3D
              style={[styles.endButton, shadows.md]}
              haptic="medium"
              onPress={goToSummary}>
              <View style={styles.endSquare} />
              <AppText variant="label" color={colors.danger}>
                Terminer le service
              </AppText>
            </Pressable3D>
          </Animated.View>
        ) : null}
      </View>

      {!sheetExpanded ? (
        <Animated.View
          entering={FadeIn.duration(200)}
          exiting={FadeOut.duration(150)}
          style={[styles.controls, { bottom: sheetHeight + spacing(2) }]}>
          <MapButton
            label={tilted ? '2D' : '3D'}
            active={tilted}
            onPress={() => {
              setTiltedState(!tilted);
              setTilted(!tilted);
            }}
          />
          <MapButton icon onPress={recenter} />
        </Animated.View>
      ) : null}

      <NextStopSheet
        phase={trip.phase}
        nextStopIndex={trip.nextStopIndex}
        progress={trip.progress}
        etaMin={trip.etaMin}
        distanceToNextM={trip.distanceToNextM}
        delayMin={trip.delayMin}
        servedCount={trip.servedCount}
        reports={trip.reports}
        onCollapsedHeight={setSheetHeight}
        onExpandedChange={setSheetExpanded}
        onReport={() => setReportOpen(true)}
        onServe={trip.serveStop}
        onShowItinerary={() => router.push('/trajet/itineraire')}
        onFinish={goToSummary}
      />

      {toast ? (
        <Animated.View
          entering={FadeIn.duration(200)}
          exiting={FadeOut.duration(200)}
          style={[styles.toast, shadows.lg, { top: insets.top + spacing(1.5) }]}>
          <View style={styles.toastIcon}>
            <Icon name="check" size={16} color={colors.blanc} bold />
          </View>
          <AppText variant="label" color={colors.blanc} style={styles.flex}>
            {toast}
          </AppText>
        </Animated.View>
      ) : null}

      <ReportSheet
        visible={reportOpen}
        onClose={() => setReportOpen(false)}
        onSelect={(kind, label) => {
          trip.addReport(kind);
          setReportOpen(false);
          setToast(`Signalement envoyé : ${label}`);
        }}
      />
    </View>
  );
}

function MapButton({
  label,
  icon,
  active,
  onPress,
}: {
  label?: string;
  icon?: boolean;
  active?: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable3D
      style={[styles.mapButton, shadows.md, active && { backgroundColor: colors.marine }]}
      onPress={onPress}
      tilt={16}>
      {icon ? (
        <Icon name="recenter" size={22} color={colors.marine} />
      ) : (
        <AppText variant="bodyBold" color={active ? colors.ambre : colors.marine}>
          {label}
        </AppText>
      )}
    </Pressable3D>
  );
}

const styles = StyleSheet.create({
  // `overflow: hidden` : la partie repliée du panneau ne doit pas déborder sur la barre d'onglets.
  container: { flex: 1, backgroundColor: colors.fond, overflow: 'hidden' },
  flex: { flex: 1 },
  top: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    paddingHorizontal: spacing(2),
    gap: spacing(1.5),
  },
  endWrap: { alignSelf: 'flex-start' },
  endButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing(1),
    backgroundColor: colors.blanc,
    borderRadius: 999,
    paddingHorizontal: spacing(2),
    paddingVertical: spacing(1.25),
  },
  endSquare: {
    width: 10,
    height: 10,
    borderRadius: 2,
    backgroundColor: colors.danger,
  },
  controls: {
    position: 'absolute',
    right: spacing(2),
    gap: spacing(1.25),
  },
  mapButton: {
    width: 48,
    height: 48,
    borderRadius: radius.sm,
    backgroundColor: colors.blanc,
    alignItems: 'center',
    justifyContent: 'center',
  },
  toast: {
    position: 'absolute',
    left: spacing(2),
    right: spacing(2),
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing(1),
    backgroundColor: colors.marine,
    borderRadius: radius.md,
    padding: spacing(1.5),
  },
  toastIcon: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: colors.succes,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
