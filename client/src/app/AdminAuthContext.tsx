import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { getCurrentAdmin, logoutAdmin } from '../services/api/authApi';
import type { AdminProfile } from '../types/admin';
import { AdminAuthContext } from './adminAuthStore';

export interface AdminAuthProviderProps {
  children: ReactNode;
}

export function AdminAuthProvider({ children }: AdminAuthProviderProps) {
  const [admin, setAdminState] = useState<AdminProfile | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const setAdmin = useCallback((nextAdmin: AdminProfile | null) => {
    setAdminState(nextAdmin);
    setIsLoading(false);
  }, []);

  const refreshSession = useCallback(async (): Promise<AdminProfile | null> => {
    setIsLoading(true);
    try {
      const profile = await getCurrentAdmin();
      setAdminState(profile);
      return profile;
    } catch {
      setAdminState(null);
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    const controller = new AbortController();

    async function hydrateSession() {
      try {
        const profile = await getCurrentAdmin(controller.signal);
        if (!cancelled) {
          setAdminState(profile);
        }
      } catch {
        if (!cancelled) {
          setAdminState(null);
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    }

    void hydrateSession();

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, []);

  const logout = useCallback(async () => {
    try {
      await logoutAdmin();
    } finally {
      setAdminState(null);
      setIsLoading(false);
    }
  }, []);

  const value = useMemo(
    () => ({
      admin,
      isLoading,
      setAdmin,
      refreshSession,
      logout,
    }),
    [admin, isLoading, setAdmin, refreshSession, logout],
  );

  return (
    <AdminAuthContext.Provider value={value}>
      {children}
    </AdminAuthContext.Provider>
  );
}
