import { cn } from '../../utils/cn';

export type StatusTone = 'waiting' | 'invited' | 'live' | 'warning' | 'danger';

export interface StatusDotProps {
  tone?: StatusTone;
  label?: string;
  pulse?: boolean;
  className?: string;
}

const DOT_CLASSES: Record<StatusTone, string> = {
  waiting: 'bg-meta',
  invited: 'bg-emerald-live',
  live: 'bg-emerald-live',
  warning: 'bg-warning',
  danger: 'bg-safety-red',
};

const LABEL_CLASSES: Record<StatusTone, string> = {
  waiting: 'text-muted',
  invited: 'text-emerald-live',
  live: 'text-emerald-live',
  warning: 'text-warning',
  danger: 'text-safety-red',
};

export function StatusDot({
  tone = 'waiting',
  label,
  pulse = false,
  className,
}: StatusDotProps) {
  return (
    <span className={cn('inline-flex items-center gap-2', className)}>
      <span
        aria-hidden="true"
        className={cn(
          'inline-block h-2 w-2 shrink-0 rounded-full',
          DOT_CLASSES[tone],
          pulse && 'motion-safe:animate-pulse',
        )}
      />
      {label ? (
        <span className={cn('text-xs font-medium', LABEL_CLASSES[tone])}>
          {label}
        </span>
      ) : null}
    </span>
  );
}
