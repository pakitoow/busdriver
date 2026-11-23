import { Modal, Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeInDown, SlideInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/ui/app-text';
import { Icon, type IconName } from '@/components/ui/icon';
import { Pressable3D } from '@/components/ui/pressable-3d';
import { colors, radius, spacing } from '@/constants/theme';

export const REPORT_KINDS: { id: string; label: string; hint: string; icon: IconName; tone: 'alerte' | 'danger' | 'marine' }[] = [
  { id: 'retard', label: 'Retard / trafic', hint: 'Embouteillage, déviation', icon: 'clock', tone: 'alerte' },
  { id: 'incident', label: 'Incident voyageur', hint: 'Malaise, altercation', icon: 'warning', tone: 'danger' },
  { id: 'technique', label: 'Problème technique', hint: 'Porte, moteur, climatisation', icon: 'bus', tone: 'marine' },
  { id: 'autre', label: 'Autre', hint: 'Tout autre signalement', icon: 'flag', tone: 'marine' },
];

const TONES = {
  alerte: { bg: colors.alerteFond, fg: colors.alerte },
  danger: { bg: colors.dangerFond, fg: colors.danger },
  marine: { bg: colors.fond, fg: colors.marine },
};

type ReportSheetProps = {
  visible: boolean;
  onClose: () => void;
  onSelect: (kind: string, label: string) => void;
};

export function ReportSheet({ visible, onClose, onSelect }: ReportSheetProps) {
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={onClose} statusBarTranslucent>
      {visible ? (
        <View style={styles.root}>
          <Animated.View entering={FadeIn.duration(200)} style={StyleSheet.absoluteFill}>
            <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Fermer" />
          </Animated.View>

          <Animated.View
            entering={SlideInDown.springify().damping(18)}
            style={[styles.sheet, { paddingBottom: insets.bottom + spacing(2) }]}>
            <View style={styles.handle} />
            <View style={styles.header}>
              <AppText variant="title">Signaler</AppText>
              <Pressable onPress={onClose} hitSlop={12} style={styles.close}>
                <Icon name="close" size={18} color={colors.marine} />
              </Pressable>
            </View>
            <AppText color={colors.texteSecondaire}>
              Le régulateur est prévenu immédiatement, avec votre position.
            </AppText>

            <View style={styles.list}>
              {REPORT_KINDS.map((kind, i) => {
                const tone = TONES[kind.tone];
                return (
                  <Animated.View key={kind.id} entering={FadeInDown.delay(80 + i * 60).springify()}>
                    <Pressable3D
                      style={styles.option}
                      tilt={6}
                      haptic="medium"
                      onPress={() => onSelect(kind.id, kind.label)}>
                      <View style={[styles.optionIcon, { backgroundColor: tone.bg }]}>
                        <Icon name={kind.icon} size={20} color={tone.fg} />
                      </View>
                      <View style={styles.flex}>
                        <AppText variant="bodyBold">{kind.label}</AppText>
                        <AppText variant="caption" color={colors.texteSecondaire}>
                          {kind.hint}
                        </AppText>
                      </View>
                      <Icon name="chevronRight" size={16} color={colors.texteSecondaire} />
                    </Pressable3D>
                  </Animated.View>
                );
              })}
            </View>
          </Animated.View>
        </View>
      ) : null}
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, justifyContent: 'flex-end' },
  backdrop: { flex: 1, backgroundColor: `${colors.marine}66` },
  sheet: {
    backgroundColor: colors.blanc,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    paddingHorizontal: spacing(2.5),
    paddingTop: spacing(1),
    gap: spacing(1),
  },
  handle: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.bordure,
    marginBottom: spacing(1),
  },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  close: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.fond,
    alignItems: 'center',
    justifyContent: 'center',
  },
  list: { gap: spacing(1), marginTop: spacing(1) },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing(1.5),
    padding: spacing(1.5),
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.bordure,
    backgroundColor: colors.blanc,
  },
  optionIcon: {
    width: 44,
    height: 44,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  flex: { flex: 1 },
});
