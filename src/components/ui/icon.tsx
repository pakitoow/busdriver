import Feather from '@expo/vector-icons/Feather';
import type { ComponentProps } from 'react';
import type { ColorValue } from 'react-native';

import { colors } from '@/constants/theme';

export type IconName = ComponentProps<typeof Feather>['name'];

type IconProps = {
  name: IconName;
  size?: number;
  color?: ColorValue;
};

/**
 * App-wide icon set (Feather — outline icons matching the mockups).
 * Browse names at https://icons.expo.fyi (filter: Feather).
 */
export function Icon({ name, size = 22, color = colors.marine }: IconProps) {
  // RN 0.88: ColorValue may be null or a processed (numeric) color, which Feather doesn't accept.
  const featherColor = color == null || typeof color === 'number' ? undefined : color;
  return <Feather name={name} size={size} color={featherColor} />;
}
