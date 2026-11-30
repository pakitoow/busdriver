import {
  createContext,
  use,
  useCallback,
  useEffect,
  useMemo,
  useState,
  type PropsWithChildren,
} from 'react';

import * as api from '@/services/api';
import { setAuthToken, setUnauthorizedHandler } from '@/services/http';
import { storage } from '@/services/storage';
import type { Driver } from '@/types/models';

const TOKEN_KEY = 'busdriver.token';
const LOCATION_PROMPT_KEY = 'busdriver.locationPromptDone';

type SessionContextValue = {
  driver: Driver | null;
  /** True while the saved session is being restored at startup (keep the splash screen). */
  isRestoring: boolean;
  /** True once the driver has answered the location prompt (allowed or "Plus tard"). */
  locationPromptDone: boolean;
  signIn: (matricule: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  completeLocationPrompt: () => void;
  /** Replace the driver after a profile/settings change. */
  setDriver: (driver: Driver) => void;
};

const SessionContext = createContext<SessionContextValue | null>(null);

/**
 * Holds the logged-in driver. The session token is kept in the secure store
 * (Keychain / Keystore) and restored at startup.
 */
export function SessionProvider({ children }: PropsWithChildren) {
  const [driver, setDriver] = useState<Driver | null>(null);
  const [isRestoring, setIsRestoring] = useState(true);
  const [locationPromptDone, setLocationPromptDone] = useState(false);

  const clearSession = useCallback(async () => {
    setAuthToken(null);
    setDriver(null);
    await storage.remove(TOKEN_KEY).catch(() => {});
  }, []);

  // Restore the saved session once.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [token, promptDone] = await Promise.all([
          storage.get(TOKEN_KEY),
          storage.get(LOCATION_PROMPT_KEY),
        ]);
        if (promptDone === 'true') setLocationPromptDone(true);
        if (token) {
          setAuthToken(token);
          const me = await api.getMe();
          if (!cancelled) setDriver(me);
        }
      } catch (e) {
        // Expired token → back to login. Offline → also login (no cached profile).
        if (e instanceof api.ApiError && e.status === 401) await clearSession();
        else setAuthToken(null);
      } finally {
        if (!cancelled) setIsRestoring(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [clearSession]);

  // Any 401 from the API means the session is no longer valid.
  useEffect(() => {
    setUnauthorizedHandler(() => void clearSession());
    return () => setUnauthorizedHandler(null);
  }, [clearSession]);

  const value = useMemo<SessionContextValue>(
    () => ({
      driver,
      isRestoring,
      locationPromptDone,
      signIn: async (matricule, password) => {
        const { token, driver: me } = await api.login(matricule.trim(), password);
        setAuthToken(token);
        await storage.set(TOKEN_KEY, token).catch(() => {});
        setDriver(me);
      },
      signOut: async () => {
        await api.logout().catch(() => {}); // best effort: log out locally even offline
        await clearSession();
      },
      completeLocationPrompt: () => {
        setLocationPromptDone(true);
        void storage.set(LOCATION_PROMPT_KEY, 'true').catch(() => {});
      },
      setDriver,
    }),
    [driver, isRestoring, locationPromptDone, clearSession]
  );

  return <SessionContext value={value}>{children}</SessionContext>;
}

export function useSession() {
  const ctx = use(SessionContext);
  if (!ctx) throw new Error('useSession must be used inside <SessionProvider>');
  return ctx;
}

/** For screens that are only reachable when logged in. */
export function useDriver(): Driver {
  const { driver } = useSession();
  if (!driver) throw new Error('useDriver called while logged out');
  return driver;
}
