/** Web fallback (expo-secure-store has no web support): localStorage, dev only. */
function safe<T>(fn: () => T, fallback: T): T {
  try {
    return fn();
  } catch {
    return fallback;
  }
}

export const storage = {
  get: async (key: string): Promise<string | null> =>
    safe(() => window.localStorage.getItem(key), null),
  set: async (key: string, value: string): Promise<void> =>
    safe(() => window.localStorage.setItem(key, value), undefined),
  remove: async (key: string): Promise<void> =>
    safe(() => window.localStorage.removeItem(key), undefined),
};
