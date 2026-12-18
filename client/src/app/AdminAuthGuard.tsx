import type { ReactNode } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { Skeleton, StatusDot } from '../components/ui';
import { useAdminAuth } from '../hooks/useAdminAuth';

export interface GuardProps {
  children?: ReactNode;
}

interface RedirectLocationState {
  from?: {
    pathname?: string;
    search?: string;
  };
}

function AdminSessionCheckScreen() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex min-h-screen items-center justify-center bg-canvas-deep px-6 text-primary"
    >
      <div className="w-full max-w-sm rounded-2xl border border-line bg-surface-card p-6">
        <div className="flex items-center justify-between">
          <span className="font-display text-lg tracking-wider text-primary">
            SMACKGYM
          </span>
          <StatusDot tone="waiting" label="Verifying session" pulse />
        </div>
        <div className="mt-5 space-y-3">
          <Skeleton className="h-4 w-3/4" rounded="md" />
          <Skeleton className="h-10 w-full" rounded="lg" />
          <Skeleton className="h-10 w-full" rounded="lg" />
        </div>
      </div>
    </div>
  );
}

/**
 * Protects authenticated admin operations views (/admin/waitlist).
 * Redirects unauthenticated visitors to /admin/login with return location state.
 */
export function AdminAuthGuard({ children }: GuardProps) {
  const { admin, isLoading } = useAdminAuth();
  const location = useLocation();

  if (isLoading) {
    return <AdminSessionCheckScreen />;
  }

  if (!admin) {
    return <Navigate to="/admin/login" replace state={{ from: location }} />;
  }

  return <>{children ?? <Outlet />}</>;
}

/**
 * Redirects already signed-in staff on /admin/login directly into the console.
 */
export function AdminGuestGuard({ children }: GuardProps) {
  const { admin, isLoading } = useAdminAuth();
  const location = useLocation();

  if (isLoading) {
    return <AdminSessionCheckScreen />;
  }

  if (admin) {
    const state = location.state as RedirectLocationState | null;
    const fromPathname = state?.from?.pathname;
    const target =
      fromPathname && fromPathname.startsWith('/admin/') && fromPathname !== '/admin/login'
        ? `${fromPathname}${state?.from?.search ?? ''}`
        : '/admin/waitlist';
    return <Navigate to={target} replace />;
  }

  return <>{children ?? <Outlet />}</>;
}
