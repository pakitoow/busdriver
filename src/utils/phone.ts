import { Linking } from 'react-native';

import { showMessage } from './dialog';

/** Opens the phone app; shows the number if calling isn't possible (simulator, tablet…). */
export async function callNumber(phone: string): Promise<void> {
  try {
    await Linking.openURL(`tel:${phone}`);
  } catch {
    showMessage('Appel impossible', `Composez le ${phone} depuis un téléphone.`);
  }
}
