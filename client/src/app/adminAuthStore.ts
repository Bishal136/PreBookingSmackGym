import { createContext } from 'react';
import type { AdminProfile } from '../types/admin';

export interface AdminAuthContextValue {
  admin: AdminProfile | null;
  isLoading: boolean;
  setAdmin: (admin: AdminProfile | null) => void;
  refreshSession: () => Promise<AdminProfile | null>;
  logout: () => Promise<void>;
}

export const AdminAuthContext = createContext<AdminAuthContextValue | null>(
  null,
);
