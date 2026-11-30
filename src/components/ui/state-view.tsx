import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { colors, spacing } from '@/constants/theme';

import { Button } from './button';
import { Icon, type IconName } from './icon';
import { Text } from './text';

/** Centered spinner while a screen loads. */
export function LoadingView() {
  return (
    <View style={styles.center} accessibilityLabel="Chargement">
      <ActivityIndicator size="large" color={colors.marine} />
    </View>
  );
}

/** Error message with a "Réessayer" button. */
export function ErrorView({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <View style={styles.center}>
      <Icon name="wifi-off" size={32} color={colors.texteSecondaire} />
      <Text color="texteSecondaire" style={styles.text}>
        {message}
      </Text>
      {onRetry && (
        <Button title="Réessayer" icon="refresh-cw" variant="secondary" onPress={onRetry} />
      )}
    </View>
  );
}

/** Empty state: icon, title, optional text and action. */
export function EmptyView({
  icon,
  title,
  message,
  actionTitle,
  onAction,
}: {
  icon: IconName;
  title: string;
  message?: string;
  actionTitle?: string;
  onAction?: () => void;
}) {
  return (
    <View style={styles.center}>
      <Icon name={icon} size={32} color={colors.texteSecondaire} />
      <Text variant="cardTitle" style={styles.text}>
        {title}
      </Text>
      {message && (
        <Text color="texteSecondaire" style={styles.text}>
          {message}
        </Text>
      )}
      {actionTitle && onAction && <Button title={actionTitle} onPress={onAction} />}
    </View>
  );
}

const styles = StyleSheet.create({
  center: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing(2),
    paddingVertical: spacing(6),
  },
  text: { textAlign: 'center' },
});
