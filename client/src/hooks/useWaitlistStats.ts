import { useCallback, useEffect, useState } from 'react';
import { getWaitlistStats } from '../services/api/waitlistApi';

export interface WaitlistStatsState {
  queuedCount: number | null;
  isLoading: boolean;
}

/**
 * Fetches live waitlist queue statistics while keeping the UI resilient
 * to offline states by gracefully falling back to baseline social proof.
 */
export function useWaitlistStats() {
  const [state, setState] = useState<WaitlistStatsState>({
    queuedCount: null,
    isLoading: true,
  });

  const refreshStats = useCallback(async (signal?: AbortSignal) => {
    try {
      const data = await getWaitlistStats(signal);
      setState({ queuedCount: data.queuedCount, isLoading: false });
    } catch {
      setState((prev) => ({ ...prev, isLoading: false }));
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    const controller = new AbortController();

    async function loadInitialStats() {
      try {
        const data = await getWaitlistStats(controller.signal);
        if (!cancelled) {
          setState({ queuedCount: data.queuedCount, isLoading: false });
        }
      } catch {
        if (!cancelled) {
          setState((prev) => ({ ...prev, isLoading: false }));
        }
      }
    }

    void loadInitialStats();

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, []);

  return {
    queuedCount: state.queuedCount,
    isLoading: state.isLoading,
    refreshStats,
  };
}
