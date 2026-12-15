import { BlurView } from 'expo-blur';
import type { ComponentRef, RefObject } from 'react';
import { StyleSheet, View } from 'react-native';

import { colors } from '@/constants/theme';

type HeaderBlurProps = {
  /**
   * The <BlurTargetView> holding the content that scrolls under the header.
   * Android blurs only that view; iOS and web blur whatever is behind.
   */
  target: RefObject<ComponentRef<typeof View> | null>;
  tint?: 'light' | 'dark';
};

/**
 * Frosted-glass background for a header, filling its parent.
 * Fade the parent's opacity in when the content starts scrolling under it.
 */
export function HeaderBlur({ target, tint = 'light' }: HeaderBlurProps) {
  return (
    <>
      <BlurView
        blurTarget={target}
        blurMethod="dimezisBlurViewSdk31Plus"
        tint={tint}
        intensity={tint === 'dark' ? 50 : 70}
        style={StyleSheet.absoluteFill}
      />
      <View style={[StyleSheet.absoluteFill, tint === 'light' ? styles.light : styles.dark]} />
    </>
  );
}

const styles = StyleSheet.create({
  // Slight veil in the screen colour so text under the glass never fights the title.
  light: { backgroundColor: `${colors.fond}80` },
  dark: { backgroundColor: `${colors.marine}B3` },
});
