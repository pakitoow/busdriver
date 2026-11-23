import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useState } from 'react';
import { StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  Easing,
  Extrapolation,
  FadeIn,
  FadeOut,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';

import { AppText } from '@/components/ui/app-text';
import { Icon } from '@/components/ui/icon';
import { colors } from '@/constants/theme';

import { LAST_STOP_INDEX, STOPS } from '../../data/line-7';
import { pointAtProgress, projectOnTiltedPlane, STOP_POINTS, type Point } from '../../geometry';
import { CityLayer, MAP_COLORS } from './city-layer';
import { BusGround, NextStopGround, RouteLayer, StopDots } from './route-layer';

const PERSPECTIVE = 900;
const MAX_TILT = 48;
const ZOOM = 1.05;
const RECENTER_SPRING = { damping: 18, stiffness: 120 };

export type MapCamera = {
  panX: SharedValue<number>;
  panY: SharedValue<number>;
  /** 0 = vue de dessus, 1 = vue 3D inclinée. */
  tilt: SharedValue<number>;
  intro: SharedValue<number>;
};

export function useMapCamera(): {
  camera: MapCamera;
  recenter: () => void;
  setTilted: (tilted: boolean) => void;
} {
  const panX = useSharedValue(0);
  const panY = useSharedValue(0);
  const tilt = useSharedValue(0);
  const intro = useSharedValue(0);

  useEffect(() => {
    // Arrivée « caméra » : on part d'une vue inclinée et lointaine.
    intro.value = withDelay(150, withTiming(1, { duration: 1400, easing: Easing.out(Easing.cubic) }));
  }, [intro]);

  return {
    camera: { panX, panY, tilt, intro },
    recenter: () => {
      panX.value = withSpring(0, RECENTER_SPRING);
      panY.value = withSpring(0, RECENTER_SPRING);
    },
    setTilted: (tilted) => {
      tilt.value = withSpring(tilted ? 1 : 0, { damping: 20, stiffness: 90 });
    },
  };
}

function cameraState(progress: number, camera: MapCamera) {
  'worklet';
  const bus = pointAtProgress(progress);
  const intro = camera.intro.value;
  const t = Math.max(camera.tilt.value, (1 - intro) * 0.9);
  return {
    x: bus.x - camera.panX.value,
    y: bus.y - camera.panY.value,
    tiltDeg: t * MAX_TILT,
    scale: ZOOM * (0.7 + 0.3 * intro) * (1 + 0.12 * t),
  };
}

type LiveMapProps = {
  progress: SharedValue<number>;
  camera: MapCamera;
  nextStopIndex: number;
  /** Hauteur réservée en bas (panneau) : le bus est centré dans l'espace restant. */
  bottomInset: number;
  topInset: number;
};

export function LiveMap({ progress, camera, nextStopIndex, bottomInset, topInset }: LiveMapProps) {
  const [size, setSize] = useState({ width: 0, height: 0 });
  const onLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    setSize({ width, height });
  };

  const anchor = {
    x: size.width / 2,
    y: topInset + (size.height - topInset - bottomInset) * 0.62,
  };

  const { panX, panY } = camera;
  const pan = Gesture.Pan()
    .onChange((e) => {
      const cam = cameraState(progress.value, camera);
      const cos = Math.cos((cam.tiltDeg * Math.PI) / 180);
      panX.set(panX.get() + e.changeX / cam.scale);
      panY.set(panY.get() + e.changeY / (cam.scale * Math.max(cos, 0.4)));
    })
    .onEnd(() => {
      // Retour automatique sur le bus après quelques secondes.
      panX.set(withDelay(5000, withSpring(0, RECENTER_SPRING)));
      panY.set(withDelay(5000, withSpring(0, RECENTER_SPRING)));
    });

  const planeStyle = useAnimatedStyle(() => {
    const cam = cameraState(progress.value, camera);
    return {
      transform: [
        { perspective: PERSPECTIVE },
        { rotateX: `${cam.tiltDeg}deg` },
        { scale: cam.scale },
      ],
    };
  });

  const worldStyle = useAnimatedStyle(() => {
    const cam = cameraState(progress.value, camera);
    return { transform: [{ translateX: -cam.x }, { translateY: -cam.y }] };
  });

  const fogStyle = useAnimatedStyle(() => ({
    opacity: Math.max(camera.tilt.value, 1 - camera.intro.value),
  }));

  const ready = size.width > 0;
  const nextIndex = Math.min(nextStopIndex, LAST_STOP_INDEX);

  return (
    <GestureDetector gesture={pan}>
      <View style={styles.container} onLayout={onLayout}>
        {ready ? (
          <>
            <Animated.View style={[styles.plane, { left: anchor.x - 1, top: anchor.y - 1 }, planeStyle]}>
              <Animated.View style={[styles.world, worldStyle]}>
                <CityLayer />
                <RouteLayer progress={progress} />
                <StopDots nextStopIndex={nextStopIndex} />
                {nextStopIndex <= LAST_STOP_INDEX ? <NextStopGround index={nextIndex} /> : null}
                <BusGround progress={progress} />
              </Animated.View>
            </Animated.View>

            <Animated.View pointerEvents="none" style={[styles.fog, fogStyle]}>
              <LinearGradient
                colors={[colors.fond, `${colors.fond}00`]}
                style={StyleSheet.absoluteFill}
              />
            </Animated.View>

            {nextStopIndex <= LAST_STOP_INDEX ? (
              <StopLabel
                key={nextIndex}
                name={STOPS[nextIndex].name}
                point={STOP_POINTS[nextIndex]}
                progress={progress}
                camera={camera}
                anchor={anchor}
              />
            ) : null}
            <BusPin progress={progress} camera={camera} anchor={anchor} />
          </>
        ) : null}
      </View>
    </GestureDetector>
  );
}

type OverlayProps = {
  progress: SharedValue<number>;
  camera: MapCamera;
  anchor: Point;
};

/** Épingle du bus, toujours debout (hors du plan incliné) : sa position est projetée. */
function BusPin({ progress, camera, anchor }: OverlayProps) {
  const style = useAnimatedStyle(() => {
    const cam = cameraState(progress.value, camera);
    const bus = pointAtProgress(progress.value);
    const p = projectOnTiltedPlane(bus.x - cam.x, bus.y - cam.y, cam.tiltDeg, cam.scale, PERSPECTIVE);
    const stem = 22 + (cam.tiltDeg / MAX_TILT) * 16;
    return {
      height: PIN_HEAD + stem,
      transform: [
        { translateX: anchor.x + p.x - PIN_HEAD / 2 },
        { translateY: anchor.y + p.y - PIN_HEAD - stem },
        { scale: Math.min(Math.max(p.depth, 0.8), 1.2) },
      ],
    };
  });

  return (
    <Animated.View pointerEvents="none" style={[styles.pin, style]}>
      <View style={styles.pinHead}>
        <Icon name="bus" size={20} color={colors.marine} />
      </View>
      <View style={styles.pinStem} />
    </Animated.View>
  );
}

const PIN_HEAD = 38;

function StopLabel({
  name,
  point,
  progress,
  camera,
  anchor,
}: OverlayProps & { name: string; point: Point }) {
  const style = useAnimatedStyle(() => {
    const cam = cameraState(progress.value, camera);
    const p = projectOnTiltedPlane(point.x - cam.x, point.y - cam.y, cam.tiltDeg, cam.scale, PERSPECTIVE);
    // Quand le bus approche, l'étiquette monte au-dessus de l'épingle pour rester lisible.
    const bus = pointAtProgress(progress.value);
    const b = projectOnTiltedPlane(bus.x - cam.x, bus.y - cam.y, cam.tiltDeg, cam.scale, PERSPECTIVE);
    const gap = Math.hypot(p.x - b.x, p.y - b.y);
    const lift = interpolate(gap, [0, 90], [PIN_HEAD + 40, 0], Extrapolation.CLAMP);
    return {
      transform: [
        { translateX: anchor.x + p.x - LABEL_WIDTH / 2 },
        { translateY: anchor.y + p.y - 46 - lift },
      ],
    };
  });

  return (
    <Animated.View pointerEvents="none" style={[styles.labelWrap, style]}>
      <Animated.View entering={FadeIn.duration(350)} exiting={FadeOut.duration(200)} style={styles.label}>
        <AppText variant="label" color={colors.blanc} numberOfLines={1}>
          {name}
        </AppText>
      </Animated.View>
      <View style={styles.labelTail} />
    </Animated.View>
  );
}

const LABEL_WIDTH = 220;

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFill,
    backgroundColor: MAP_COLORS.street,
    overflow: 'hidden',
  },
  plane: {
    position: 'absolute',
    width: 2,
    height: 2,
  },
  world: {
    position: 'absolute',
    left: 1,
    top: 1,
    width: 0,
    height: 0,
  },
  fog: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    height: '45%',
  },
  pin: {
    position: 'absolute',
    left: 0,
    top: 0,
    width: PIN_HEAD,
    alignItems: 'center',
    transformOrigin: 'center bottom',
  },
  pinHead: {
    width: PIN_HEAD,
    height: PIN_HEAD,
    borderRadius: 12,
    backgroundColor: colors.ambre,
    borderWidth: 3,
    borderColor: colors.blanc,
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: `0px 6px 14px ${colors.marine}40`,
  },
  pinStem: {
    flex: 1,
    width: 3,
    borderRadius: 2,
    backgroundColor: colors.texteSecondaire,
    opacity: 0.7,
  },
  labelWrap: {
    position: 'absolute',
    left: 0,
    top: 0,
    width: LABEL_WIDTH,
    alignItems: 'center',
  },
  label: {
    backgroundColor: colors.marine,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 6,
    boxShadow: `0px 6px 14px ${colors.marine}40`,
  },
  labelTail: {
    width: 10,
    height: 10,
    marginTop: -6,
    backgroundColor: colors.marine,
    transform: [{ rotate: '45deg' }],
  },
});
