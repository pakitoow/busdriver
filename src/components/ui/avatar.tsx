import { StyleSheet, View } from 'react-native';

import { colors, radius } from '@/constants/theme';
import { initials } from '@/utils/format';

import { Text } from './text';

type AvatarProps = {
  firstName: string;
  lastName: string;
  size?: 'md' | 'lg';
};

/** Initials in a circle ("YB"): marine on Accueil, amber on the Profil header. */
export function Avatar({ firstName, lastName, size = 'md' }: AvatarProps) {
  const large = size === 'lg';
  return (
    <View
      accessibilityLabel={`${firstName} ${lastName}`}
      style={[
        styles.base,
        large ? styles.large : styles.medium,
        { backgroundColor: large ? colors.ambre : colors.marine },
      ]}>
      <Text variant={large ? 'screenTitle' : 'label'} color={large ? 'marine' : 'ambre'}>
        {initials(firstName, lastName)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  base: { borderRadius: radius.full, alignItems: 'center', justifyContent: 'center' },
  medium: { width: 48, height: 48 },
  large: { width: 72, height: 72 },
});
