import { BlurView } from 'expo-blur';
import type { ComponentRef, RefObject } from 'react';
import { StyleSheet, View } from 'react-native';

import { colors } from '@/constants/theme';

type HeaderBlurProps = {
  /**
   * The <BlurTargetView> holding the content that passes under the bar.
   * Android blurs only that view; iOS and web blur whatever is behind.
   * Without a target, only the translucent veil is drawn.
   */
  target: RefObject<ComponentRef<typeof View> | null> | null;
  tint?: 'light' | 'dark';
  /** Translucent colour laid over the blur (defaults to the screen background). */
  veil?: string;
};

/**
 * Frosted-glass background for a header or the tab bar, filling its parent.
 * Fade the parent's opacity in when content starts passing under it.
 */
export function HeaderBlur({ target, tint = 'light', veil }: HeaderBlurProps) {
  return (
    <>
      {target && (
        <BlurView
          blurTarget={target}
          blurMethod="dimezisBlurViewSdk31Plus"
          tint={tint}
          intensity={tint === 'dark' ? 50 : 70}
          style={StyleSheet.absoluteFill}
        />
      )}
      <View
        style={[
          StyleSheet.absoluteFill,
          veil ? { backgroundColor: veil } : tint === 'light' ? styles.light : styles.dark,
        ]}
      />
    </>
  );
}

const styles = StyleSheet.create({
  // Slight veil in the screen colour so text under the glass never fights the title.
  light: { backgroundColor: `${colors.fond}80` },
  dark: { backgroundColor: `${colors.marine}B3` },
});
