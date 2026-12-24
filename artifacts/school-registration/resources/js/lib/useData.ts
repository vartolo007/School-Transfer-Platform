import { useCallback, useEffect, useRef, useState } from 'react';
import { api, ApiError } from './api';

/**
 * Loads a GET endpoint and optionally re-requests it. Old data stays on screen while
 * refreshing, so forms are never unmounted and typed text is kept.
 */
export function useData<T>(path: string | null, intervalMs?: number) {
  const [state, setState] = useState<{ path: string | null; data?: T; error?: ApiError }>({ path });
  const latest = useRef(0);

  const reload = useCallback(async () => {
    if (!path) return;
    const request = ++latest.current;
    try {
      const data = await api<T>(path);
      if (request === latest.current) setState({ path, data });
    } catch (error) {
      if (request === latest.current) {
        setState((old) => ({ path, data: old.path === path ? old.data : undefined, error: error as ApiError }));
      }
    }
  }, [path]);

  useEffect(() => {
    let stopped = false;
    let timer: number | undefined;
    const tick = async () => {
      await reload();
      if (!stopped && intervalMs) timer = window.setTimeout(tick, intervalMs);
    };
    void tick();
    return () => {
      stopped = true;
      latest.current++;
      window.clearTimeout(timer);
    };
  }, [reload, intervalMs]);

  const current = state.path === path ? state : undefined;
  return { data: current?.data, error: current?.error, reload };
}

export const POLL = 3000;
