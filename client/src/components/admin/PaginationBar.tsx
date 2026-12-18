import type { PaginationMeta } from '../../types/admin';
import { cn } from '../../utils/cn';
import { formatNumber } from '../../utils/formatters';

export interface PaginationBarProps {
  pagination: PaginationMeta;
  onPageChange: (page: number) => void;
  disabled?: boolean;
}

type PageToken = number | 'ellipsis-left' | 'ellipsis-right';

function buildPageSequence(current: number, total: number): PageToken[] {
  if (total <= 5) {
    return Array.from({ length: total }, (_, idx) => idx + 1);
  }

  const tokens: PageToken[] = [1];

  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);

  if (start > 2) {
    tokens.push('ellipsis-left');
  }

  for (let page = start; page <= end; page += 1) {
    tokens.push(page);
  }

  if (end < total - 1) {
    tokens.push('ellipsis-right');
  }

  tokens.push(total);
  return tokens;
}

/**
 * Penpot P04B TableFooterRow showing `Showing X–Y of N` and compact page controls.
 */
export function PaginationBar({
  pagination,
  onPageChange,
  disabled = false,
}: PaginationBarProps) {
  const { page, limit, total, totalPages } = pagination;
  const startItem = total === 0 ? 0 : (page - 1) * limit + 1;
  const endItem = total === 0 ? 0 : Math.min(total, page * limit);
  const tokens = buildPageSequence(page, Math.max(1, totalPages));

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line-admin px-6 py-3">
      <p className="text-[12.5px] text-meta tabular-nums">
        {total === 0
          ? 'Showing 0 of 0'
          : `Showing ${formatNumber(startItem)}–${formatNumber(endItem)} of ${formatNumber(total)}`}
      </p>

      <nav
        aria-label="Subscribers pagination"
        className="flex flex-wrap items-center gap-1.5"
      >
        <button
          type="button"
          disabled={disabled || page <= 1}
          onClick={() => onPageChange(page - 1)}
          className="inline-flex h-7 items-center justify-center rounded-full border border-line-admin px-3 text-xs font-medium text-[#b8c0c0] transition-colors hover:border-subtle hover:text-primary cursor-pointer disabled:border-line-admin/60 disabled:text-meta disabled:opacity-60 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-electric-lime"
        >
          Previous
        </button>

        {tokens.map((token) => {
          if (typeof token !== 'number') {
            return (
              <span
                key={token}
                aria-hidden="true"
                className="inline-flex h-7 w-6 items-center justify-center text-xs text-[#9ba3a3]"
              >
                &hellip;
              </span>
            );
          }

          const isCurrent = token === page;
          return (
            <button
              key={token}
              type="button"
              disabled={disabled}
              aria-label={`Page ${token}`}
              aria-current={isCurrent ? 'page' : undefined}
              onClick={() => onPageChange(token)}
              className={cn(
                'inline-flex h-7 min-w-7 items-center justify-center rounded-full px-2 text-xs tabular-nums transition-colors cursor-pointer disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-electric-lime',
                isCurrent
                  ? 'border border-[#2a3030] bg-[#202424] font-semibold text-primary-soft'
                  : 'text-[#9ba3a3] hover:bg-[#1b1f1f] hover:text-primary',
              )}
            >
              {token}
            </button>
          );
        })}

        <button
          type="button"
          disabled={disabled || page >= totalPages}
          onClick={() => onPageChange(page + 1)}
          className="inline-flex h-7 items-center justify-center rounded-full border border-[#2a3030] px-3 text-xs font-medium text-[#b8c0c0] transition-colors hover:border-subtle hover:text-primary cursor-pointer disabled:border-line-admin/60 disabled:text-meta disabled:opacity-60 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-electric-lime"
        >
          Next
        </button>
      </nav>
    </div>
  );
}
