import {
  createContext,
  use,
  useCallback,
  useEffect,
  useMemo,
  useState,
  type PropsWithChildren,
} from 'react';
import { AppState } from 'react-native';

import * as api from '@/services/api';

const POLL_MS = 30_000;

type UnreadContextValue = {
  /** Unread depot messages (badge on the Messages tab, dot on the bell). */
  count: number;
  refresh: () => Promise<void>;
  markAllRead: () => Promise<void>;
};

const UnreadContext = createContext<UnreadContextValue | null>(null);

/** Polls the unread messages count while the app is in the foreground. */
export function UnreadProvider({ children }: PropsWithChildren) {
  const [count, setCount] = useState(0);

  const refresh = useCallback(async () => {
    try {
      setCount(await api.getUnreadCount());
    } catch {
      // Keep the last known value (offline…)
    }
  }, []);

  const markAllRead = useCallback(async () => {
    setCount(0);
    try {
      await api.markMessagesRead();
    } catch {
      void refresh();
    }
  }, [refresh]);

  useEffect(() => {
    const poll = () => {
      api
        .getUnreadCount()
        .then(setCount)
        .catch(() => {}); // keep the last known value (offline…)
    };
    poll();
    let timer = setInterval(poll, POLL_MS);
    const subscription = AppState.addEventListener('change', (state) => {
      clearInterval(timer);
      if (state === 'active') {
        poll();
        timer = setInterval(poll, POLL_MS);
      }
    });
    return () => {
      clearInterval(timer);
      subscription.remove();
    };
  }, []);

  const value = useMemo(() => ({ count, refresh, markAllRead }), [count, refresh, markAllRead]);
  return <UnreadContext value={value}>{children}</UnreadContext>;
}

export function useUnread() {
  const ctx = use(UnreadContext);
  if (!ctx) throw new Error('useUnread must be used inside <UnreadProvider>');
  return ctx;
}
