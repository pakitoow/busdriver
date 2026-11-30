import { useFocusEffect } from 'expo-router';
import { useCallback, useLayoutEffect, useRef, useState } from 'react';

import { errorMessage } from '@/services/api';

export type ApiState<T> = {
  data: T | undefined;
  /** French error message of the last failed load. */
  error: string | undefined;
  /** True during the first load (no data yet). */
  loading: boolean;
  /** True while reloading with data already shown (pull-to-refresh). */
  refreshing: boolean;
  reload: () => Promise<void>;
  /** Replace the data locally after a mutation (no reload). */
  setData: (data: T) => void;
};

/**
 * Loads data with an api.* function each time the screen gets focus, and again
 * whenever `key` changes. Stale responses are ignored.
 *
 *   const stops = useApi(`stops:${serviceId}`, () => api.getStops(serviceId));
 */
export function useApi<T>(key: string, fetcher: () => Promise<T>): ApiState<T> {
  // Data is tagged with the key it was loaded for: a new key never shows stale data.
  const [state, setState] = useState<{ key: string; data: T }>();
  const [error, setError] = useState<string>();
  const [pending, setPending] = useState(true);
  const requestId = useRef(0);
  const fetcherRef = useRef(fetcher);

  useLayoutEffect(() => {
    fetcherRef.current = fetcher;
  });

  const load = useCallback(async (forKey: string) => {
    const id = ++requestId.current;
    setPending(true);
    try {
      const result = await fetcherRef.current();
      if (id === requestId.current) {
        setState({ key: forKey, data: result });
        setError(undefined);
      }
    } catch (e) {
      if (id === requestId.current) setError(errorMessage(e));
    } finally {
      if (id === requestId.current) setPending(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void load(key);
    }, [load, key])
  );

  const data = state?.key === key ? state.data : undefined;
  const reload = useCallback(() => load(key), [load, key]);
  const setData = useCallback((value: T) => setState({ key, data: value }), [key]);

  return {
    data,
    error,
    loading: data === undefined && (pending || !error),
    refreshing: pending && data !== undefined,
    reload,
    setData,
  };
}
