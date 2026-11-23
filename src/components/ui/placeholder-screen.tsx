import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText } from '@/components/ui/app-text';
import { Icon, type IconName } from '@/components/ui/icon';
import { colors, radius, spacing } from '@/constants/theme';

type PlaceholderScreenProps = {
  title: string;
  icon: IconName;
  children?: ReactNode;
};

/** Écran temporaire pour les onglets qui ne sont pas encore construits. */
export function PlaceholderScreen({ title, icon, children }: PlaceholderScreenProps) {
  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <AppText variant="display">{title}</AppText>
      <View style={styles.card}>
        <View style={styles.iconCircle}>
          <Icon name={icon} size={28} color={colors.marine} />
        </View>
        <AppText variant="heading">Bientôt disponible</AppText>
        <AppText color={colors.texteSecondaire} style={styles.center}>
          Cette section sera construite prochainement.
        </AppText>
        {children}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.fond,
    padding: spacing(2.5),
    gap: spacing(2),
  },
  card: {
    backgroundColor: colors.blanc,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.bordure,
    padding: spacing(3),
    alignItems: 'center',
    gap: spacing(1),
  },
  iconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.alerteFond,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing(1),
  },
  center: { textAlign: 'center' },
});
