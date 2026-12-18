import { useState } from 'react';
import { motion, MotionConfig } from 'framer-motion';
import { Copy, Download, Loader2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { AdminTopBar } from '../components/admin/AdminTopBar';
import { FilterToolbar } from '../components/admin/FilterToolbar';
import { MetricStrip } from '../components/admin/MetricStrip';
import { PaginationBar } from '../components/admin/PaginationBar';
import { SubscribersTable } from '../components/admin/SubscribersTable';
import { TACTICAL_EASE } from '../components/motion/motionConfig';
import { ToastBanner } from '../components/ui';
import { useAdminAuth } from '../hooks/useAdminAuth';
import { useAdminSubscribers } from '../hooks/useAdminSubscribers';

/**
 * Page 3 (/admin/waitlist): Protected Waitlist & Partner Pilot Operations Console (Penpot P04B).
 */
export function WaitlistAdminPage() {
  const { admin, logout } = useAdminAuth();
  const navigate = useNavigate();
  const [isSigningOut, setIsSigningOut] = useState(false);

  const {
    query,
    searchInput,
    setSearchInput,
    selectedIds,
    data,
    isLoading,
    fetchError,
    mutatingRowId,
    isCopyingEmails,
    toast,
    dismissToast,
    setTab,
    setPlatform,
    setPage,
    resetFilters,
    toggleRowSelection,
    toggleAllVisible,
    handleCopyEmails,
    exportCsvUrl,
    handleInviteOrResend,
    refresh,
  } = useAdminSubscribers();

  const handleSignOut = async () => {
    setIsSigningOut(true);
    try {
      await logout();
      void navigate('/admin/login', { replace: true });
    } finally {
      setIsSigningOut(false);
    }
  };

  const selectedBadge =
    selectedIds.length > 0 ? ` (${selectedIds.length})` : '';

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-canvas-admin text-primary selection:bg-electric-lime selection:text-on-lime">
        {admin ? (
          <AdminTopBar
            admin={admin}
            onSignOut={() => void handleSignOut()}
            isSigningOut={isSigningOut}
          />
        ) : null}

        <main className="mx-auto max-w-[1280px] px-5 py-6 sm:px-8 sm:py-7 lg:px-10">
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: TACTICAL_EASE }}
            className="space-y-5"
          >
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div>
                <h1 className="text-[26px] font-bold tracking-tight text-primary-soft">
                  Subscribers
                </h1>
                <p className="mt-0.5 text-[13.5px] text-[#9ba3a3]">
                  Pre-launch sign-ups and partner pilot requests.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  disabled={isCopyingEmails}
                  onClick={() => void handleCopyEmails()}
                  className="inline-flex h-[38px] items-center justify-center gap-2 rounded-full border border-line-admin bg-[#161919] px-4 text-[13px] font-medium text-primary-soft transition-colors hover:border-subtle hover:bg-[#1d2121] cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-electric-lime"
                >
                  {isCopyingEmails ? (
                    <Loader2
                      className="h-3.5 w-3.5 animate-spin"
                      aria-hidden="true"
                    />
                  ) : (
                    <Copy className="h-3.5 w-3.5 text-[#9ba3a3]" aria-hidden="true" />
                  )}
                  <span>Copy emails{selectedBadge}</span>
                </button>

                <a
                  href={exportCsvUrl}
                  download="smackgym-subscribers.csv"
                  className="inline-flex h-[38px] items-center justify-center gap-2 rounded-full bg-electric-lime px-4 text-[13px] font-semibold text-[#0b0d0d] transition-colors hover:bg-lime-press focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-electric-lime"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Export CSV{selectedBadge}</span>
                </a>
              </div>
            </div>

            {toast ? (
              <ToastBanner
                tone={toast.tone}
                message={toast.message}
                onDismiss={dismissToast}
              />
            ) : null}

            <MetricStrip metrics={data?.metrics} isLoading={isLoading} />

            <FilterToolbar
              activeTab={query.tab}
              onTabChange={setTab}
              tabCounts={data?.tabCounts}
              searchInput={searchInput}
              onSearchChange={setSearchInput}
              platform={query.platform}
              onPlatformChange={setPlatform}
            />

            <section
              aria-label="Waitlist and partner subscribers table"
              className="overflow-hidden rounded-2xl border border-line-admin bg-[#141717]"
            >
              <SubscribersTable
                rows={data?.rows ?? []}
                isLoading={isLoading}
                fetchError={fetchError}
                selectedIds={selectedIds}
                mutatingRowId={mutatingRowId}
                onToggleRow={toggleRowSelection}
                onToggleAllVisible={toggleAllVisible}
                onInviteOrResend={(row) => void handleInviteOrResend(row)}
                onResetFilters={resetFilters}
                onRetry={refresh}
              />

              {data ? (
                <PaginationBar
                  pagination={data.pagination}
                  onPageChange={setPage}
                  disabled={isLoading}
                />
              ) : null}
            </section>
          </motion.div>
        </main>
      </div>
    </MotionConfig>
  );
}
