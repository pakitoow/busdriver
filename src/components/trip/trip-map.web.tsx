import { useState } from 'react';
import { StyleSheet, View, type LayoutChangeEvent } from 'react-native';

import { Icon, Text } from '@/components/ui';
import { colors, fonts, radius, spacing } from '@/constants/theme';
import type { Coordinates } from '@/types/models';

import type { TripMapProps } from './trip-map';

/**
 * Web fallback: react-native-maps has no web support, so the route is drawn
 * schematically from the stop coordinates (same props as the native map).
 */
export function TripMap({ stops, busPosition, edgePadding }: TripMapProps) {
  const [size, setSize] = useState({ width: 0, height: 0 });
  const onLayout = (e: LayoutChangeEvent) => setSize(e.nativeEvent.layout);

  const points = [...stops.map((s) => s.coords), ...(busPosition ? [busPosition] : [])];
  const lats = points.map((p) => p.latitude);
  const lngs = points.map((p) => p.longitude);
  const [minLat, maxLat, minLng, maxLng] = [
    Math.min(...lats),
    Math.max(...lats),
    Math.min(...lngs),
    Math.max(...lngs),
  ];
  const margin = 48;
  const area = {
    width: Math.max(1, size.width - margin * 2),
    height: Math.max(1, size.height - edgePadding.top - edgePadding.bottom - margin * 2),
  };
  const scale = Math.min(
    area.width / Math.max(maxLng - minLng, 1e-6),
    area.height / Math.max(maxLat - minLat, 1e-6)
  );
  const project = (c: Coordinates) => ({
    x: margin + (c.longitude - minLng) * scale + (area.width - (maxLng - minLng) * scale) / 2,
    y:
      edgePadding.top +
      margin +
      (maxLat - c.latitude) * scale +
      (area.height - (maxLat - minLat) * scale) / 2,
  });

  const projected = stops.map((s) => ({ stop: s, ...project(s.coords) }));
  const bus = busPosition ? project(busPosition) : null;

  return (
    <View style={[StyleSheet.absoluteFill, styles.background]} onLayout={onLayout}>
      {size.width > 0 &&
        projected.slice(1).map((b, i) => {
          const a = projected[i];
          const length = Math.hypot(b.x - a.x, b.y - a.y);
          const angle = Math.atan2(b.y - a.y, b.x - a.x);
          return (
            <View
              key={b.stop.id}
              style={[
                styles.segment,
                {
                  width: length,
                  left: (a.x + b.x) / 2 - length / 2,
                  top: (a.y + b.y) / 2 - 2.5,
                  transform: [{ rotate: `${angle}rad` }],
                  backgroundColor:
                    b.stop.status === 'served' ? colors.texteSecondaire : colors.marine,
                },
              ]}
            />
          );
        })}

      {size.width > 0 &&
        projected.map(({ stop, x, y }) => {
          const next = stop.status === 'next';
          const dot = next ? 20 : 14;
          return (
            <View
              key={stop.id}
              style={{ position: 'absolute', left: x - dot / 2, top: y - dot / 2 }}>
              <View
                style={[
                  styles.stop,
                  { width: dot, height: dot },
                  stop.status === 'served' && styles.stopServed,
                  next && styles.stopNext,
                ]}
              />
              {next && (
                <View style={styles.label}>
                  <Text variant="small" color="blanc" style={styles.labelText} numberOfLines={1}>
                    {stop.name}
                  </Text>
                </View>
              )}
            </View>
          );
        })}

      {bus && size.width > 0 && (
        <View style={[styles.bus, { left: bus.x - 18, top: bus.y - 18 }]}>
          <Icon name="truck" size={18} color={colors.marine} />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  background: { backgroundColor: colors.marineFond, overflow: 'hidden' },
  segment: { position: 'absolute', height: 5, borderRadius: radius.full },
  stop: {
    borderRadius: radius.full,
    backgroundColor: colors.blanc,
    borderWidth: 3,
    borderColor: colors.marine,
  },
  stopServed: { borderColor: colors.texteSecondaire },
  stopNext: { backgroundColor: colors.ambre },
  label: {
    position: 'absolute',
    bottom: 28,
    left: -60,
    width: 140,
    alignItems: 'center',
  },
  labelText: {
    fontFamily: fonts.bold,
    paddingHorizontal: spacing(1.5),
    paddingVertical: spacing(0.5),
    borderRadius: radius.full,
    backgroundColor: colors.marine,
    overflow: 'hidden',
  },
  bus: {
    position: 'absolute',
    width: 36,
    height: 36,
    borderRadius: radius.full,
    backgroundColor: colors.ambre,
    borderWidth: 3,
    borderColor: colors.blanc,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
