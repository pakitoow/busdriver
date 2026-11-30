import { Alert } from 'react-native';

/** Native dialogs (Alert). The web version lives in dialog.web.ts. */

export function showMessage(title: string, message?: string): void {
  Alert.alert(title, message);
}

export function confirmAction(options: {
  title: string;
  message?: string;
  confirmText: string;
  destructive?: boolean;
}): Promise<boolean> {
  return new Promise((resolve) => {
    Alert.alert(
      options.title,
      options.message,
      [
        { text: 'Annuler', style: 'cancel', onPress: () => resolve(false) },
        {
          text: options.confirmText,
          style: options.destructive ? 'destructive' : 'default',
          onPress: () => resolve(true),
        },
      ],
      { cancelable: true, onDismiss: () => resolve(false) }
    );
  });
}

export type DialogAction = { text: string; onPress: () => void };

/** A few choices + "Fermer". */
export function chooseAction(title: string, message: string, actions: DialogAction[]): void {
  Alert.alert(title, message, [
    ...actions.map((a) => ({ text: a.text, onPress: a.onPress })),
    { text: 'Fermer', style: 'cancel' as const },
  ]);
}
