import { router } from 'expo-router';
import { StyleSheet } from 'react-native';

import { AppText } from '@/components/ui/app-text';
import { Icon } from '@/components/ui/icon';
import { PlaceholderScreen } from '@/components/ui/placeholder-screen';
import { Pressable3D } from '@/components/ui/pressable-3d';
import { colors, radius, spacing } from '@/constants/theme';

export default function AccueilScreen() {
  return (
    <PlaceholderScreen title="Accueil" icon="home">
      <Pressable3D style={styles.cta} haptic="medium" onPress={() => router.navigate('/trajet')}>
        <Icon name="trajet" size={18} color={colors.marine} />
        <AppText variant="bodyBold">Ouvrir le trajet en cours</AppText>
      </Pressable3D>
    </PlaceholderScreen>
  );
}

const styles = StyleSheet.create({
  cta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing(1),
    marginTop: spacing(2),
    backgroundColor: colors.ambre,
    borderRadius: radius.md,
    paddingHorizontal: spacing(2.5),
    paddingVertical: spacing(1.75),
  },
});
