import type { ReactNode } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Info,
  X,
} from 'lucide-react';
import { cn } from '../../utils/cn';

export type ToastTone = 'success' | 'error' | 'info' | 'warning';

export interface ToastBannerProps {
  tone?: ToastTone;
  title?: string;
  message: string;
  onDismiss?: () => void;
  action?: ReactNode;
  className?: string;
}

const TONE_CLASSES: Record<ToastTone, string> = {
  success: 'bg-[#122019] border-emerald-live/50 text-primary-soft',
  error: 'bg-danger-surface border-safety-red/60 text-primary-soft',
  warning: 'bg-[#241b0c] border-warning/50 text-primary-soft',
  info: 'bg-[#101c26] border-info/50 text-primary-soft',
};

const ICON_CLASSES: Record<ToastTone, string> = {
  success: 'text-emerald-live',
  error: 'text-safety-red',
  warning: 'text-warning',
  info: 'text-info',
};

function renderToneIcon(tone: ToastTone) {
  switch (tone) {
    case 'success':
      return <CheckCircle2 className="h-4 w-4" aria-hidden="true" />;
    case 'error':
      return <AlertCircle className="h-4 w-4" aria-hidden="true" />;
    case 'warning':
      return <AlertTriangle className="h-4 w-4" aria-hidden="true" />;
    case 'info':
      return <Info className="h-4 w-4" aria-hidden="true" />;
  }
}

export function ToastBanner({
  tone = 'info',
  title,
  message,
  onDismiss,
  action,
  className,
}: ToastBannerProps) {
  const isError = tone === 'error';

  return (
    <div
      role={isError ? 'alert' : 'status'}
      aria-live={isError ? 'assertive' : 'polite'}
      className={cn(
        'flex items-start justify-between gap-3 rounded-xl border px-4 py-3 text-sm',
        TONE_CLASSES[tone],
        className,
      )}
    >
      <div className="flex min-w-0 items-start gap-2.5">
        <span className={cn('mt-0.5 shrink-0', ICON_CLASSES[tone])}>
          {renderToneIcon(tone)}
        </span>
        <div className="min-w-0">
          {title ? (
            <p className="font-semibold text-primary leading-snug">{title}</p>
          ) : null}
          <p className="text-primary-soft/90 leading-snug">{message}</p>
          {action ? <div className="mt-2">{action}</div> : null}
        </div>
      </div>

      {onDismiss ? (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss notification"
          className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-muted transition-colors hover:bg-white/10 hover:text-primary cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      ) : null}
    </div>
  );
}
