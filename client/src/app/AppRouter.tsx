import { lazy, Suspense } from 'react';
import { Navigate, Outlet, Route, Routes } from 'react-router-dom';
import { Skeleton, StatusDot } from '../components/ui';
import { NotFoundPage } from '../pages/NotFoundPage';
import { WaitlistLandingPage } from '../pages/WaitlistLandingPage';
import { AdminAuthProvider } from './AdminAuthContext';
import { AdminAuthGuard, AdminGuestGuard } from './AdminAuthGuard';

const AdminLoginPage = lazy(() =>
  import('../pages/AdminLoginPage').then((mod) => ({
    default: mod.AdminLoginPage,
  })),
);

const WaitlistAdminPage = lazy(() =>
  import('../pages/WaitlistAdminPage').then((mod) => ({
    default: mod.WaitlistAdminPage,
  })),
);

function RouteLoadingFallback() {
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
          <StatusDot tone="waiting" label="Loading view" pulse />
        </div>
        <div className="mt-5 space-y-3">
          <Skeleton className="h-4 w-2/3" rounded="md" />
          <Skeleton className="h-10 w-full" rounded="lg" />
        </div>
      </div>
    </div>
  );
}

/**
 * Isolates AdminAuthProvider session hydration to /admin/* routes so `/` stays lightweight
 * and anonymous public waitlist visitors never trigger unnecessary 401 checks.
 */
function AdminBranchLayout() {
  return (
    <AdminAuthProvider>
      <Outlet />
    </AdminAuthProvider>
  );
}

export function AppRouter() {
  return (
    <Routes>
      <Route path="/" element={<WaitlistLandingPage />} />

      <Route element={<AdminBranchLayout />}>
        <Route path="/admin" element={<Navigate to="/admin/waitlist" replace />} />
        <Route
          path="/admin/login"
          element={
            <AdminGuestGuard>
              <Suspense fallback={<RouteLoadingFallback />}>
                <AdminLoginPage />
              </Suspense>
            </AdminGuestGuard>
          }
        />
        <Route
          path="/admin/waitlist"
          element={
            <AdminAuthGuard>
              <Suspense fallback={<RouteLoadingFallback />}>
                <WaitlistAdminPage />
              </Suspense>
            </AdminAuthGuard>
          }
        />
      </Route>

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
