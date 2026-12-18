import { Loader2, SearchX } from 'lucide-react';
import type { SubscriberRow } from '../../types/admin';
import { cn } from '../../utils/cn';
import {
  ACCESS_TARGET_LABELS,
  formatJoinedDate,
  STATUS_LABELS,
  SUBSCRIBER_TYPE_LABELS,
} from '../../utils/formatters';
import { Button, Skeleton, StatusDot } from '../ui';

export interface SubscribersTableProps {
  rows: SubscriberRow[];
  isLoading: boolean;
  fetchError: string | null;
  selectedIds: string[];
  mutatingRowId: string | null;
  onToggleRow: (rowId: string) => void;
  onToggleAllVisible: () => void;
  onInviteOrResend: (row: SubscriberRow) => void;
  onResetFilters: () => void;
  onRetry: () => void;
}

const SKELETON_ROW_KEYS = [0, 1, 2, 3, 4, 5, 6] as const;

/**
 * Penpot P04B subscribers table card with bulk checkboxes, live status dot,
 * per-row Invite/Resend actions, loading skeletons, and empty/error states.
 */
export function SubscribersTable({
  rows,
  isLoading,
  fetchError,
  selectedIds,
  mutatingRowId,
  onToggleRow,
  onToggleAllVisible,
  onInviteOrResend,
  onResetFilters,
  onRetry,
}: SubscribersTableProps) {
  const allVisibleSelected =
    rows.length > 0 && rows.every((row) => selectedIds.includes(row.id));
  const someVisibleSelected =
    rows.some((row) => selectedIds.includes(row.id)) && !allVisibleSelected;

  if (isLoading && rows.length === 0) {
    return (
      <div
        aria-label="Loading subscribers"
        className="divide-y divide-[#1c2020]"
      >
        <div className="flex h-[42px] items-center px-6">
          <Skeleton className="h-3 w-48" rounded="sm" />
        </div>
        {SKELETON_ROW_KEYS.map((slot) => (
          <div
            key={slot}
            className="flex h-[57px] items-center justify-between gap-4 px-6"
          >
            <div className="flex items-center gap-4">
              <Skeleton className="h-4 w-4" rounded="sm" />
              <Skeleton className="h-4 w-48" rounded="sm" />
            </div>
            <Skeleton className="h-4 w-24" rounded="sm" />
            <Skeleton className="h-4 w-24" rounded="sm" />
            <Skeleton className="h-7 w-16" rounded="full" />
          </div>
        ))}
      </div>
    );
  }

  if (fetchError && rows.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
        <p className="text-sm font-semibold text-primary-soft">
          Unable to load subscribers
        </p>
        <p className="mt-1.5 max-w-md text-xs text-muted">{fetchError}</p>
        <Button
          type="button"
          variant="secondary"
          size="sm"
          onClick={onRetry}
          className="mt-5 rounded-full"
        >
          Retry
        </Button>
      </div>
    );
  }

  if (!isLoading && rows.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-line-admin bg-[#181c1c] text-muted">
          <SearchX className="h-5 w-5" aria-hidden="true" />
        </div>
        <p className="mt-4 text-sm font-semibold text-primary-soft">
          No subscribers match the current filters
        </p>
        <p className="mt-1 text-xs text-meta">
          Try clearing your search term or switching back to all segments.
        </p>
        <Button
          type="button"
          variant="secondary"
          size="sm"
          onClick={onResetFilters}
          className="mt-5 rounded-full"
        >
          Reset filters
        </Button>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[760px] border-collapse text-left">
        <thead>
          <tr className="h-[42px] border-b border-line-admin text-[11px] font-semibold tracking-[0.06em] text-meta uppercase">
            <th scope="col" className="w-12 pl-6 pr-2">
              <input
                type="checkbox"
                aria-label="Select all visible subscribers"
                checked={allVisibleSelected}
                ref={(element) => {
                  if (element) {
                    element.indeterminate = someVisibleSelected;
                  }
                }}
                onChange={onToggleAllVisible}
                className="h-[15px] w-[15px] rounded-[4px] border border-[#2a3030] bg-[#101313] accent-electric-lime cursor-pointer align-middle"
              />
            </th>
            <th scope="col" className="px-3">
              EMAIL
            </th>
            <th scope="col" className="px-3">
              TYPE
            </th>
            <th scope="col" className="px-3">
              ACCESS
            </th>
            <th scope="col" className="px-3">
              JOINED
            </th>
            <th scope="col" className="px-3">
              STATUS
            </th>
            <th scope="col" className="pl-3 pr-6 text-right">
              ACTION
            </th>
          </tr>
        </thead>

        <tbody className="divide-y divide-[#1c2020]">
          {rows.map((row) => {
            const isSelected = selectedIds.includes(row.id);
            const isInvited = row.status === 'invited';
            const isMutating = mutatingRowId === row.id;

            return (
              <tr
                key={row.id}
                className={cn(
                  'h-[57px] transition-colors duration-150',
                  isSelected
                    ? 'bg-[#1a1f1b]'
                    : 'hover:bg-[#191d1d]/80',
                )}
              >
                <td className="pl-6 pr-2">
                  <input
                    type="checkbox"
                    aria-label={`Select ${row.email}`}
                    checked={isSelected}
                    onChange={() => onToggleRow(row.id)}
                    className="h-[15px] w-[15px] rounded-[4px] border border-[#2a3030] bg-[#101313] accent-electric-lime cursor-pointer align-middle"
                  />
                </td>

                <td className="px-3 text-[13.5px] font-medium text-primary-soft">
                  <div className="flex items-center gap-2">
                    <span className="truncate max-w-[290px]">{row.email}</span>
                    {row.ukAcDomain ? (
                      <span className="inline-flex shrink-0 items-center rounded-full border border-[#2a3926] bg-[#141f14] px-2 py-0.5 text-[10px] font-semibold text-electric-lime">
                        .ac.uk
                      </span>
                    ) : null}
                  </div>
                </td>

                <td className="px-3 text-[13px] text-[#9ba3a3]">
                  {SUBSCRIBER_TYPE_LABELS[row.subscriberType]}
                </td>

                <td className="px-3 text-[13px] text-[#9ba3a3]">
                  {ACCESS_TARGET_LABELS[row.accessTarget]}
                </td>

                <td className="px-3 text-[13px] text-meta tabular-nums whitespace-nowrap">
                  {formatJoinedDate(row.createdAt)}
                </td>

                <td className="px-3">
                  <StatusDot
                    tone={isInvited ? 'invited' : 'waiting'}
                    label={STATUS_LABELS[row.status]}
                  />
                </td>

                <td className="pl-3 pr-6 text-right">
                  <button
                    type="button"
                    disabled={Boolean(mutatingRowId)}
                    onClick={() => onInviteOrResend(row)}
                    aria-label={
                      isInvited
                        ? `Resend invite to ${row.email}`
                        : `Invite ${row.email}`
                    }
                    className={cn(
                      'inline-flex h-[30px] min-w-[66px] items-center justify-center gap-1.5 rounded-full border px-3.5 text-[12.5px] font-medium transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-electric-lime',
                      isInvited
                        ? 'border-line-admin text-[#9ba3a3] hover:border-subtle hover:text-primary'
                        : 'border-[#2a3030] text-[#b8c0c0] hover:border-electric-lime hover:text-electric-lime',
                    )}
                  >
                    {isMutating ? (
                      <>
                        <Loader2
                          className="h-3 w-3 animate-spin"
                          aria-hidden="true"
                        />
                        <span>Sending</span>
                      </>
                    ) : isInvited ? (
                      'Resend'
                    ) : (
                      'Invite'
                    )}
                  </button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
