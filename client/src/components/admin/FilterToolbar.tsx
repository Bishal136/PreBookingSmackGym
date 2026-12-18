import { motion } from 'framer-motion';
import { ChevronDown, Search, X } from 'lucide-react';
import type {
  PlatformFilter,
  SubscriberTab,
  SubscriberTabCounts,
} from '../../types/admin';
import { cn } from '../../utils/cn';
import { formatNumber } from '../../utils/formatters';
import { SPRING_SNAPPY } from '../motion/motionConfig';

export interface FilterToolbarProps {
  activeTab: SubscriberTab;
  onTabChange: (tab: SubscriberTab) => void;
  tabCounts?: SubscriberTabCounts | null;
  searchInput: string;
  onSearchChange: (nextSearch: string) => void;
  platform: PlatformFilter;
  onPlatformChange: (platform: PlatformFilter) => void;
}

const TAB_ITEMS: Array<{ id: SubscriberTab; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'waitlist', label: 'Waitlist' },
  { id: 'partners', label: 'Partners' },
  { id: 'invited', label: 'Invited' },
];

const PLATFORM_FILTER_OPTIONS: Array<{
  value: PlatformFilter;
  label: string;
}> = [
  { value: 'all', label: 'All platforms' },
  { value: 'android', label: 'Android' },
  { value: 'web', label: 'Web' },
  { value: 'both', label: 'Android + Web' },
  { value: '1_25', label: '1–25 seats' },
  { value: '25_100', label: '25–100 seats' },
  { value: '100_plus', label: '100+ seats' },
];

/**
 * Segment pills (`All`, `Waitlist`, `Partners`, `Invited`), debounced email search,
 * and platform/roster filter dropdown matching Penpot P04B FilterToolbar.
 */
export function FilterToolbar({
  activeTab,
  onTabChange,
  tabCounts,
  searchInput,
  onSearchChange,
  platform,
  onPlatformChange,
}: FilterToolbarProps) {
  return (
    <div className="flex flex-col justify-between gap-3 lg:flex-row lg:items-center">
      <div
        role="tablist"
        aria-label="Subscriber segment filter"
        className="flex flex-wrap items-center gap-2"
      >
        {TAB_ITEMS.map((item) => {
          const isSelected = activeTab === item.id;
          const count = tabCounts?.[item.id] ?? 0;

          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => onTabChange(item.id)}
              className={cn(
                'relative inline-flex min-h-[34px] items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[12.5px] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-electric-lime',
                isSelected
                  ? 'font-semibold text-[#0b0d0d]'
                  : 'border border-line-admin bg-[#161919] font-medium text-[#9ba3a3] hover:border-subtle hover:text-primary',
              )}
            >
              {isSelected ? (
                <motion.span
                  layoutId="admin-filter-pill"
                  transition={SPRING_SNAPPY}
                  aria-hidden="true"
                  className="absolute inset-0 rounded-full bg-primary"
                />
              ) : null}
              <span className="relative z-10">{item.label}</span>
              <span
                className={cn(
                  'relative z-10 tabular-nums',
                  isSelected ? 'text-[#0b0d0d]/80' : 'text-meta',
                )}
              >
                {formatNumber(count)}
              </span>
            </button>
          );
        })}
      </div>

      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
        <div className="flex h-9 w-full items-center gap-2 rounded-full border border-line-admin bg-[#101313] px-3.5 transition-colors focus-within:border-electric-lime sm:w-[260px]">
          <Search
            className="h-3.5 w-3.5 shrink-0 text-meta"
            aria-hidden="true"
          />
          <label htmlFor="admin-subscriber-search" className="sr-only">
            Search subscriber email
          </label>
          <input
            id="admin-subscriber-search"
            type="search"
            value={searchInput}
            onChange={(event) => onSearchChange(event.target.value)}
            placeholder="Search email..."
            className="w-full min-w-0 bg-transparent text-[12.5px] text-primary placeholder:text-meta outline-none"
          />
          {searchInput ? (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              aria-label="Clear search"
              className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-meta hover:text-primary cursor-pointer"
            >
              <X className="h-3 w-3" aria-hidden="true" />
            </button>
          ) : null}
        </div>

        <div className="relative inline-flex items-center">
          <label htmlFor="admin-platform-filter" className="sr-only">
            Filter by platform or roster size
          </label>
          <select
            id="admin-platform-filter"
            value={platform}
            onChange={(event) =>
              onPlatformChange(event.target.value as PlatformFilter)
            }
            className="h-9 w-full appearance-none rounded-full border border-line-admin bg-[#1b1f1f] pr-8 pl-4 text-[12.5px] font-medium text-[#9ba3a3] outline-none transition-colors hover:border-subtle hover:text-primary focus:border-electric-lime cursor-pointer sm:w-auto"
          >
            {PLATFORM_FILTER_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
          <ChevronDown
            className="pointer-events-none absolute right-3 h-3.5 w-3.5 text-meta"
            aria-hidden="true"
          />
        </div>
      </div>
    </div>
  );
}
