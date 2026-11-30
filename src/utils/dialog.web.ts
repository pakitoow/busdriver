/** Web dialogs: react-native-web's Alert is a no-op, so use the browser ones. */
import type { DialogAction } from './dialog';

export type { DialogAction };

export function showMessage(title: string, message?: string): void {
  window.alert(message ? `${title}\n\n${message}` : title);
}

export async function confirmAction(options: {
  title: string;
  message?: string;
  confirmText: string;
  destructive?: boolean;
}): Promise<boolean> {
  return window.confirm(options.message ? `${options.title}\n\n${options.message}` : options.title);
}

export function chooseAction(title: string, message: string, actions: DialogAction[]): void {
  // One confirm per action, in order, until one is accepted.
  for (const action of actions) {
    if (window.confirm(`${title}\n\n${message}\n\n${action.text} ?`)) {
      action.onPress();
      return;
    }
  }
}
