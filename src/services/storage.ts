import * as SecureStore from 'expo-secure-store';

/** Small key/value store. Native: Keychain / Keystore via expo-secure-store. */
export const storage = {
  get: (key: string): Promise<string | null> => SecureStore.getItemAsync(key),
  set: (key: string, value: string): Promise<void> => SecureStore.setItemAsync(key, value),
  remove: (key: string): Promise<void> => SecureStore.deleteItemAsync(key),
};
