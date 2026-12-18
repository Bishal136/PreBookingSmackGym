import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  copySubscriberEmails,
  getExportSubscribersCsvUrl,
  inviteSubscriber,
  listSubscribers,
  resendSubscriberInvite,
} from '../services/api/adminSubscribersApi';
import { isApiError } from '../services/api/httpClient';
import type {
  PlatformFilter,
  SubscriberRow,
  SubscribersDashboardData,
  SubscriberTab,
} from '../types/admin';
import { copyTextToClipboard } from '../utils/clipboard';
import { useAdminAuth } from './useAdminAuth';

export interface AdminToastState {
  tone: 'success' | 'error' | 'warning' | 'info';
  message: string;
}

interface QueryState {
  tab: SubscriberTab;
  platform: PlatformFilter;
  search: string;
  page: number;
}

const PAGE_LIMIT = 7;

export function useAdminSubscribers(searchDebounceMs = 280) {
  const { setAdmin } = useAdminAuth();

  const [query, setQuery] = useState<QueryState>({
    tab: 'all',
    platform: 'all',
    search: '',
    page: 1,
  });
  const [searchInput, setSearchInput] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const [data, setData] = useState<SubscribersDashboardData | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [mutatingRowId, setMutatingRowId] = useState<string | null>(null);
  const [isCopyingEmails, setIsCopyingEmails] = useState<boolean>(false);
  const [toast, setToast] = useState<AdminToastState | null>(null);
  const [reloadNonce, setReloadNonce] = useState(0);

  // Sync debounced search text into server query and reset page cleanly inside async timer
  useEffect(() => {
    const trimmed = searchInput.trim();
    const timer = window.setTimeout(() => {
      setQuery((prev) => {
        if (prev.search === trimmed) {
          return prev;
        }
        setSelectedIds([]);
        return { ...prev, search: trimmed, page: 1 };
      });
    }, searchDebounceMs);

    return () => {
      window.clearTimeout(timer);
    };
  }, [searchInput, searchDebounceMs]);

  const handleUnauthorized = useCallback(
    (error: unknown): boolean => {
      if (isApiError(error) && error.status === 401) {
        setAdmin(null);
        return true;
      }
      return false;
    },
    [setAdmin],
  );

  // Fetch subscribers whenever query parameters or manual refresh trigger change
  useEffect(() => {
    let cancelled = false;
    const controller = new AbortController();

    async function loadSubscribers() {
      try {
        const result = await listSubscribers(
          {
            tab: query.tab,
            platform: query.platform,
            search: query.search || undefined,
            page: query.page,
            limit: PAGE_LIMIT,
          },
          controller.signal,
        );

        if (!cancelled) {
          setData(result);
          setFetchError(null);
        }
      } catch (error) {
        if (cancelled) {
          return;
        }
        if (handleUnauthorized(error)) {
          return;
        }
        setFetchError(
          isApiError(error)
            ? error.message
            : 'Unable to load subscriber records right now.',
        );
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    }

    void loadSubscribers();

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [
    query.tab,
    query.platform,
    query.search,
    query.page,
    reloadNonce,
    handleUnauthorized,
  ]);

  const refresh = useCallback(() => {
    setReloadNonce((prev) => prev + 1);
  }, []);

  const setTab = useCallback((tab: SubscriberTab) => {
    setSelectedIds([]);
    setIsLoading(true);
    setQuery((prev) => ({ ...prev, tab, page: 1 }));
  }, []);

  const setPlatform = useCallback((platform: PlatformFilter) => {
    setSelectedIds([]);
    setIsLoading(true);
    setQuery((prev) => ({ ...prev, platform, page: 1 }));
  }, []);

  const setPage = useCallback((page: number) => {
    setSelectedIds([]);
    setIsLoading(true);
    setQuery((prev) => ({ ...prev, page: Math.max(1, page) }));
  }, []);

  const resetFilters = useCallback(() => {
    setSelectedIds([]);
    setSearchInput('');
    setIsLoading(true);
    setQuery({ tab: 'all', platform: 'all', search: '', page: 1 });
  }, []);

  const toggleRowSelection = useCallback((rowId: string) => {
    setSelectedIds((prev) =>
      prev.includes(rowId)
        ? prev.filter((id) => id !== rowId)
        : [...prev, rowId],
    );
  }, []);

  const toggleAllVisible = useCallback(() => {
    const visibleIds = (data?.rows ?? []).map((row) => row.id);
    if (visibleIds.length === 0) {
      return;
    }

    setSelectedIds((prev) => {
      const allSelected = visibleIds.every((id) => prev.includes(id));
      if (allSelected) {
        return prev.filter((id) => !visibleIds.includes(id));
      }
      const nextSet = new Set(prev);
      for (const id of visibleIds) {
        nextSet.add(id);
      }
      return Array.from(nextSet);
    });
  }, [data?.rows]);

  const bulkParams = useMemo(
    () =>
      selectedIds.length > 0
        ? { ids: selectedIds }
        : {
            tab: query.tab,
            platform: query.platform,
            search: query.search || undefined,
          },
    [selectedIds, query.tab, query.platform, query.search],
  );

  const exportCsvUrl = useMemo(
    () => getExportSubscribersCsvUrl(bulkParams),
    [bulkParams],
  );

  const handleCopyEmails = useCallback(async () => {
    setIsCopyingEmails(true);
    try {
      const payload = await copySubscriberEmails(bulkParams);
      if (payload.count === 0) {
        setToast({
          tone: 'info',
          message: 'No matching subscriber emails to copy.',
        });
        return;
      }

      const copied = await copyTextToClipboard(payload.emails.join(', '));
      setToast(
        copied
          ? {
              tone: 'success',
              message: `Copied ${payload.count} ${payload.count === 1 ? 'email' : 'emails'} to clipboard`,
            }
          : {
              tone: 'warning',
              message:
                'Clipboard access is unavailable in this browser context.',
            },
      );
    } catch (error) {
      if (handleUnauthorized(error)) {
        return;
      }
      setToast({
        tone: 'error',
        message: isApiError(error)
          ? error.message
          : 'Failed to copy subscriber emails.',
      });
    } finally {
      setIsCopyingEmails(false);
    }
  }, [bulkParams, handleUnauthorized]);

  const handleInviteOrResend = useCallback(
    async (row: SubscriberRow) => {
      setMutatingRowId(row.id);
      try {
        const isResend = row.status === 'invited';
        const result = isResend
          ? await resendSubscriberInvite(row.id)
          : await inviteSubscriber(row.id);

        setToast({
          tone: 'success',
          message: isResend
            ? `Resent early access invite to ${result.email}`
            : `Invite sent to ${result.email}`,
        });
        refresh();
      } catch (error) {
        if (handleUnauthorized(error)) {
          return;
        }
        if (isApiError(error) && error.status === 429) {
          setToast({
            tone: 'warning',
            message: error.message,
          });
        } else {
          setToast({
            tone: 'error',
            message: isApiError(error)
              ? error.message
              : 'Unable to send invitation right now.',
          });
        }
      } finally {
        setMutatingRowId(null);
      }
    },
    [handleUnauthorized, refresh],
  );

  return {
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
    dismissToast: () => setToast(null),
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
  };
}
