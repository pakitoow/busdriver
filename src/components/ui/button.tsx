import { ActivityIndicator, StyleSheet, type ViewStyle } from 'react-native';
import Animated from 'react-native-reanimated';

import { colors, layout, radius, spacing, type ColorName } from '@/constants/theme';

import { Icon, type IconName } from './icon';
import { enterFade } from './motion';
import { PressableScale } from './pressable-scale';
import { Text } from './text';

type ButtonVariant = 'primary' | 'secondary' | 'danger' | 'ghost';

type ButtonProps = {
  title: string;
  onPress?: () => void;
  variant?: ButtonVariant;
  icon?: IconName;
  disabled?: boolean;
  loading?: boolean;
  style?: ViewStyle;
};

const VARIANTS: Record<ButtonVariant, { bg: ColorName; fg: ColorName; border?: ColorName }> = {
  primary: { bg: 'ambre', fg: 'marine' },
  secondary: { bg: 'blanc', fg: 'marine', border: 'bordure' },
  danger: { bg: 'blanc', fg: 'danger', border: 'danger' },
  ghost: { bg: 'fond', fg: 'marine' },
};

/** Buttons from the style guide: "Démarrer le service" (primary), "Signaler" (secondary), "Appel d'urgence" (danger). */
export function Button({
  title,
  onPress,
  variant = 'primary',
  icon,
  disabled,
  loading,
  style,
}: ButtonProps) {
  const v = VARIANTS[variant];
  const isDisabled = disabled || loading;

  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      onPress={onPress}
      disabled={isDisabled}
      haptic={variant === 'primary' || variant === 'danger' ? 'medium' : 'light'}
      containerStyle={style}
      style={[
        styles.base,
        {
          backgroundColor: isDisabled ? colors.bordure : colors[v.bg],
          borderColor: v.border ? colors[v.border] : 'transparent',
        },
      ]}>
      {loading ? (
        <Animated.View key="loading" entering={enterFade}>
          <ActivityIndicator color={colors[v.fg]} />
        </Animated.View>
      ) : (
        <Animated.View key="content" entering={enterFade} style={styles.content}>
          {icon && (
            <Icon name={icon} size={20} color={colors[isDisabled ? 'texteSecondaire' : v.fg]} />
          )}
          <Text variant="figure" color={isDisabled ? 'texteSecondaire' : v.fg}>
            {title}
          </Text>
        </Animated.View>
      )}
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  base: {
    height: layout.buttonHeight,
    borderRadius: radius.md,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing(3),
  },
  content: { flexDirection: 'row', alignItems: 'center', gap: spacing(1.5) },
});
