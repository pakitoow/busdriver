import type { ViewStyle } from 'react-native';

import { colors } from '@/constants/theme';

/** Ombres portées cohérentes (iOS, Android et web via boxShadow). */
export const shadows = {
  sm: { boxShadow: `0px 2px 8px ${colors.marine}14` },
  md: { boxShadow: `0px 8px 24px ${colors.marine}1F` },
  lg: { boxShadow: `0px 16px 40px ${colors.marine}29` },
  amber: { boxShadow: `0px 10px 24px ${colors.ambre}66` },
} satisfies Record<string, ViewStyle>;
