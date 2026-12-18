import type { SubscriberMetrics } from '../../types/admin';
import { formatNumber } from '../../utils/formatters';
import { Skeleton } from '../ui';

export interface MetricStripProps {
  metrics?: SubscriberMetrics | null;
  isLoading: boolean;
}

/**
 * 4-cell KPI summary bar matching Penpot P04B MetricStrip on #141717.
 */
export function MetricStrip({ metrics, isLoading }: MetricStripProps) {
  if (isLoading && !metrics) {
    return (
      <section
        aria-label="Waitlist metrics loading"
        className="grid grid-cols-2 divide-y divide-x divide-line-admin rounded-2xl border border-line-admin bg-[#141717] md:grid-cols-4 md:divide-y-0"
      >
        {[0, 1, 2, 3].map((slot) => (
          <div key={slot} className="p-4 sm:px-6 sm:py-4">
            <Skeleton className="h-3.5 w-24" rounded="sm" />
            <Skeleton className="mt-2.5 h-6 w-20" rounded="md" />
          </div>
        ))}
      </section>
    );
  }

  const safeMetrics: SubscriberMetrics = metrics ?? {
    totalSignups: 0,
    todaySignups: 0,
    waitlistCount: 0,
    partnerCount: 0,
    invitedCount: 0,
  };

  return (
    <section
      aria-label="Subscriber summary metrics"
      className="grid grid-cols-2 divide-x divide-y divide-line-admin overflow-hidden rounded-2xl border border-line-admin bg-[#141717] md:grid-cols-4 md:divide-y-0"
    >
      <div className="px-5 py-4 sm:px-6">
        <p className="text-[12.5px] font-medium text-[#9ba3a3]">
          Total sign-ups
        </p>
        <div className="mt-1.5 flex flex-wrap items-baseline gap-2.5">
          <span className="text-[22px] font-bold tracking-tight text-primary-soft">
            {formatNumber(safeMetrics.totalSignups)}
          </span>
          <span className="text-xs font-medium text-emerald-live">
            +{formatNumber(safeMetrics.todaySignups)} today
          </span>
        </div>
      </div>

      <div className="px-5 py-4 sm:px-6">
        <p className="text-[12.5px] font-medium text-[#9ba3a3]">Waitlist</p>
        <div className="mt-1.5 flex flex-wrap items-baseline gap-2.5">
          <span className="text-[22px] font-bold tracking-tight text-primary-soft">
            {formatNumber(safeMetrics.waitlistCount)}
          </span>
          <span className="text-xs font-medium text-meta">
            Android &amp; Web
          </span>
        </div>
      </div>

      <div className="px-5 py-4 sm:px-6">
        <p className="text-[12.5px] font-medium text-[#9ba3a3]">
          Partner pilots
        </p>
        <div className="mt-1.5 flex flex-wrap items-baseline gap-2.5">
          <span className="text-[22px] font-bold tracking-tight text-primary-soft">
            {formatNumber(safeMetrics.partnerCount)}
          </span>
          <span className="text-xs font-medium text-meta">
            Coaches &amp; universities
          </span>
        </div>
      </div>

      <div className="px-5 py-4 sm:px-6">
        <p className="text-[12.5px] font-medium text-[#9ba3a3]">
          Invites sent
        </p>
        <div className="mt-1.5 flex flex-wrap items-baseline gap-2.5">
          <span className="text-[22px] font-bold tracking-tight text-primary-soft">
            {formatNumber(safeMetrics.invitedCount)}
          </span>
          <span className="text-xs font-medium text-meta">
            Confirmed dispatch
          </span>
        </div>
      </div>
    </section>
  );
}
