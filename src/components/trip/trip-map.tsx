import { useEffect, useRef } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import MapView, { Marker, Polyline, PROVIDER_DEFAULT } from 'react-native-maps';

import { Icon, Text } from '@/components/ui';
import { colors, fonts, radius, spacing } from '@/constants/theme';
import type { Coordinates, Stop } from '@/types/models';

export type TripMapProps = {
  stops: Stop[];
  busPosition: Coordinates | null;
  /** Extra space hidden by the overlays, so the bus stays visible. */
  edgePadding: { top: number; bottom: number };
};

/** Live map of the trip (react-native-maps — works in Expo Go on iOS and Android). */
export function TripMap({ stops, busPosition, edgePadding }: TripMapProps) {
  const mapRef = useRef<MapView>(null);
  const next = stops.find((s) => s.status === 'next');
  // Served stops are always the first ones: grey path behind the bus, marine path ahead.
  const servedPath = stops.filter((s) => s.status === 'served').map((s) => s.coords);
  const remainingPath = stops.slice(Math.max(0, servedPath.length - 1)).map((s) => s.coords);

  // Keep the bus and the next stop in view.
  const focusKey = `${busPosition?.latitude},${busPosition?.longitude},${next?.id}`;
  useEffect(() => {
    const points = [busPosition, next?.coords].filter((p): p is Coordinates => !!p);
    if (points.length === 0) return;
    mapRef.current?.fitToCoordinates(points, {
      edgePadding: { top: edgePadding.top, bottom: edgePadding.bottom, left: 60, right: 60 },
      animated: true,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusKey]);

  const recenter = () => {
    if (busPosition) mapRef.current?.animateCamera({ center: busPosition, zoom: 16 });
  };

  return (
    <View style={StyleSheet.absoluteFill}>
      <MapView
        ref={mapRef}
        provider={PROVIDER_DEFAULT}
        style={StyleSheet.absoluteFill}
        initialRegion={
          stops[0] && {
            ...stops[0].coords,
            latitudeDelta: 0.06,
            longitudeDelta: 0.06,
          }
        }
        showsPointsOfInterests={false}
        showsCompass={false}
        toolbarEnabled={false}>
        {remainingPath.length > 1 && (
          <Polyline coordinates={remainingPath} strokeColor={colors.marine} strokeWidth={5} />
        )}
        {servedPath.length > 1 && (
          <Polyline coordinates={servedPath} strokeColor={colors.texteSecondaire} strokeWidth={5} />
        )}

        {stops.map((stop) => (
          <Marker
            key={stop.id}
            coordinate={stop.coords}
            title={stop.name}
            anchor={{ x: 0.5, y: 0.5 }}
            tracksViewChanges={false}>
            <View
              style={[
                styles.stop,
                stop.status === 'served' && styles.stopServed,
                stop.status === 'next' && styles.stopNext,
              ]}
            />
          </Marker>
        ))}

        {next && (
          <Marker coordinate={next.coords} anchor={{ x: 0.5, y: 1.6 }} tracksViewChanges={false}>
            <View style={styles.label}>
              <Text variant="small" color="blanc" style={styles.labelText}>
                {next.name}
              </Text>
            </View>
          </Marker>
        )}

        {busPosition && (
          <Marker
            coordinate={busPosition}
            anchor={{ x: 0.5, y: 0.5 }}
            title="Votre bus"
            zIndex={10}
            tracksViewChanges={false}>
            <View style={styles.bus}>
              <Icon name="truck" size={18} color={colors.marine} />
            </View>
          </Marker>
        )}
      </MapView>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Recentrer sur le bus"
        onPress={recenter}
        style={[styles.recenter, { bottom: edgePadding.bottom + spacing(2) }]}>
        <Icon name="crosshair" />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  stop: {
    width: 14,
    height: 14,
    borderRadius: radius.full,
    backgroundColor: colors.blanc,
    borderWidth: 3,
    borderColor: colors.marine,
  },
  stopServed: { borderColor: colors.texteSecondaire },
  stopNext: { width: 20, height: 20, backgroundColor: colors.ambre },
  label: {
    paddingHorizontal: spacing(1.5),
    paddingVertical: spacing(0.5),
    borderRadius: radius.full,
    backgroundColor: colors.marine,
  },
  labelText: { fontFamily: fonts.bold },
  bus: {
    width: 36,
    height: 36,
    borderRadius: radius.full,
    backgroundColor: colors.ambre,
    borderWidth: 3,
    borderColor: colors.blanc,
    alignItems: 'center',
    justifyContent: 'center',
  },
  recenter: {
    position: 'absolute',
    right: spacing(2.5),
    width: 48,
    height: 48,
    borderRadius: radius.full,
    backgroundColor: colors.blanc,
    borderWidth: 1,
    borderColor: colors.bordure,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
