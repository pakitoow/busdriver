import { memo } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { colors, fonts } from '@/constants/theme';

import { AVENUE_Y, STREET_STEP_X, STREET_STEP_Y, STREET_X, STREET_Y } from '../../data/line-7';

export const MAP_COLORS = {
  street: '#FAFBFD',
  roof: '#E7ECF2',
  wall: '#D6DEE8',
  park: '#D9EFDF',
  parkEdge: '#C2E3CB',
  tree: '#B4DBBF',
};

// La grille déborde largement du tracé pour remplir l'écran, même incliné en 3D.
const COLS = range(
  STREET_X[0] - STREET_STEP_X * 4,
  STREET_X[STREET_X.length - 1] + STREET_STEP_X * 4,
  STREET_STEP_X
);
const ROWS = range(
  STREET_Y[0] - STREET_STEP_Y * 4,
  STREET_Y[STREET_Y.length - 1] + STREET_STEP_Y * 4,
  STREET_STEP_Y
);

const STREET_HALF = 11;
const AVENUE_HALF = 16;
const WALL = 6;

/** Blocs transformés en parcs (coin haut-gauche « rue x / rue y »). */
const PARKS = new Set(['350:240', '70:840', '490:690', '-70:390', '630:390', '210:-60']);
const LABELED_PARK = '350:240';

type Block = {
  key: string;
  x: number;
  y: number;
  w: number;
  h: number;
  park: boolean;
  split: number;
};

const BLOCKS: Block[] = [];
for (let c = 0; c < COLS.length - 1; c++) {
  for (let r = 0; r < ROWS.length - 1; r++) {
    const x0 = COLS[c];
    const y0 = ROWS[r];
    const top = y0 + (y0 === AVENUE_Y ? AVENUE_HALF : STREET_HALF);
    const bottom = ROWS[r + 1] - (ROWS[r + 1] === AVENUE_Y ? AVENUE_HALF : STREET_HALF);
    const key = `${x0}:${y0}`;
    BLOCKS.push({
      key,
      x: x0 + STREET_HALF,
      y: top,
      w: STREET_STEP_X - STREET_HALF * 2,
      h: bottom - top,
      park: PARKS.has(key),
      split: Math.abs(c * 7 + r * 3) % 3,
    });
  }
}

function range(from: number, to: number, step: number) {
  const out: number[] = [];
  for (let v = from; v <= to; v += step) out.push(v);
  return out;
}

/**
 * Fond de carte stylisé : îlots en légère extrusion (mur + toit), parcs et
 * noms de rues. Entièrement statique — rendu une seule fois.
 */
export const CityLayer = memo(function CityLayer() {
  return (
    <>
      {BLOCKS.map((b) =>
        b.park ? <Park key={b.key} block={b} /> : <Buildings key={b.key} block={b} />
      )}
      <StreetLabel x={STREET_X[3] + 70} y={AVENUE_Y} text="AVENUE PRINCIPALE" />
      <StreetLabel x={STREET_X[2] + 70} y={STREET_Y[5]} text="RUE DE LA RÉPUBLIQUE" />
      <StreetLabel x={STREET_X[1] + 70} y={STREET_Y[6]} text="BD DU CENTRE" />
      <StreetLabel x={STREET_X[4]} y={AVENUE_Y + 75} text="RUE DES ORANGERS" vertical />
    </>
  );
});

function Buildings({ block }: { block: Block }) {
  const { x, y, w, h, split } = block;
  const gap = 6;
  const parts =
    split === 1
      ? [
          { x, y, w: w * 0.55 - gap / 2, h },
          { x: x + w * 0.55 + gap / 2, y, w: w * 0.45 - gap / 2, h },
        ]
      : split === 2
        ? [
            { x, y, w, h: h * 0.45 - gap / 2 },
            { x, y: y + h * 0.45 + gap / 2, w, h: h * 0.55 - gap / 2 },
          ]
        : [{ x, y, w, h }];

  return parts.map((p, i) => (
    <View key={i} style={[styles.building, { left: p.x, top: p.y, width: p.w, height: p.h }]}>
      <View style={styles.roof} />
    </View>
  ));
}

function Park({ block }: { block: Block }) {
  const { x, y, w, h, key } = block;
  return (
    <View style={[styles.park, { left: x, top: y, width: w, height: h }]}>
      {[0.2, 0.5, 0.8].map((fx, i) => (
        <View
          key={i}
          style={[styles.tree, { left: w * fx - 7, top: (i % 2 ? h * 0.72 : h * 0.22) - 7 }]}
        />
      ))}
      {key === LABELED_PARK ? <Text style={styles.parkLabel}>Parc</Text> : null}
    </View>
  );
}

function StreetLabel({
  x,
  y,
  text,
  vertical,
}: {
  x: number;
  y: number;
  text: string;
  vertical?: boolean;
}) {
  return (
    <View
      pointerEvents="none"
      style={[
        styles.labelBox,
        { left: x - 90, top: y - 7 },
        vertical && { transform: [{ rotate: '-90deg' }] },
      ]}>
      <Text style={styles.streetLabel} numberOfLines={1}>
        {text}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  building: {
    position: 'absolute',
    borderRadius: 6,
    backgroundColor: MAP_COLORS.wall,
  },
  roof: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: WALL,
    borderRadius: 6,
    backgroundColor: MAP_COLORS.roof,
  },
  park: {
    position: 'absolute',
    borderRadius: 8,
    backgroundColor: MAP_COLORS.park,
    borderWidth: 1,
    borderColor: MAP_COLORS.parkEdge,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tree: {
    position: 'absolute',
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: MAP_COLORS.tree,
  },
  parkLabel: {
    fontFamily: fonts.medium,
    fontSize: 11,
    color: colors.succes,
    opacity: 0.8,
  },
  labelBox: {
    position: 'absolute',
    width: 180,
    height: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  streetLabel: {
    fontFamily: fonts.bold,
    fontSize: 8,
    letterSpacing: 1.2,
    color: colors.texteSecondaire,
    opacity: 0.85,
  },
});
