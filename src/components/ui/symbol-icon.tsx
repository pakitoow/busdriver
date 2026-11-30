import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import semiBold from 'expo-symbols/androidWeights/semiBold';
import type { StyleProp, ViewStyle } from 'react-native';

import { colors } from '@/constants/theme';

type SymbolName = Extract<SymbolViewProps['name'], object>;

/**
 * Registre d'icônes : SF Symbols sur iOS, Material Symbols sur Android / web.
 * Ajoutez une entrée ici plutôt que d'appeler SymbolView directement.
 */
const ICONS = {
  home: { ios: 'house', android: 'home', web: 'home' },
  planning: { ios: 'calendar', android: 'calendar_month', web: 'calendar_month' },
  trajet: { ios: 'location.north', android: 'near_me', web: 'near_me' },
  messages: { ios: 'bubble.left', android: 'chat_bubble', web: 'chat_bubble' },
  profil: { ios: 'person', android: 'person', web: 'person' },
  clock: { ios: 'clock', android: 'schedule', web: 'schedule' },
  warning: { ios: 'exclamationmark.triangle', android: 'warning', web: 'warning' },
  check: { ios: 'checkmark', android: 'check', web: 'check' },
  chevronRight: { ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' },
  chevronLeft: { ios: 'chevron.left', android: 'chevron_left', web: 'chevron_left' },
  recenter: { ios: 'scope', android: 'my_location', web: 'my_location' },
  bus: { ios: 'bus.fill', android: 'directions_bus', web: 'directions_bus' },
  arrowRight: { ios: 'arrow.right', android: 'arrow_forward', web: 'arrow_forward' },
  stop: { ios: 'stop.fill', android: 'stop', web: 'stop' },
  route: {
    ios: 'point.topleft.down.to.point.bottomright.curvepath',
    android: 'route',
    web: 'route',
  },
  flag: { ios: 'flag.fill', android: 'flag', web: 'flag' },
  close: { ios: 'xmark', android: 'close', web: 'close' },
  navigation: { ios: 'location.north.fill', android: 'navigation', web: 'navigation' },
} satisfies Record<string, SymbolName>;

export type IconName = keyof typeof ICONS;

type IconProps = {
  name: IconName;
  size?: number;
  color?: string;
  bold?: boolean;
  style?: StyleProp<ViewStyle>;
};

export function Icon({ name, size = 22, color = colors.marine, bold, style }: IconProps) {
  return (
    <SymbolView
      name={ICONS[name]}
      size={size}
      tintColor={color}
      weight={bold ? { ios: 'semibold', android: semiBold } : undefined}
      style={style}
    />
  );
}
