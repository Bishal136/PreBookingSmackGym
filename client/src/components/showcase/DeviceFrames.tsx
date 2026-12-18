import type { ReactNode } from 'react';
import { Maximize2 } from 'lucide-react';
import { cn } from '../../utils/cn';

export interface BrowserMockupFrameProps {
  url: string;
  imageSrc: string;
  imageAlt: string;
  className?: string;
  screenClassName?: string;
  rightBadge?: ReactNode;
  onExpand?: () => void;
  expandLabel?: string;
}

/**
 * Desktop SaaS browser frame using exact 1440x844 aspect ratio and object-contain
 * so sidebar, top actions, and footer buttons are never sliced on left/right edges.
 */
export function BrowserMockupFrame({
  url,
  imageSrc,
  imageAlt,
  className,
  screenClassName = 'aspect-[1440/844]',
  rightBadge,
  onExpand,
  expandLabel = 'Expand preview to full view',
}: BrowserMockupFrameProps) {
  return (
    <div
      className={cn(
        'overflow-hidden rounded-2xl border border-[#2e3535] bg-[#111414] shadow-2xl',
        className,
      )}
    >
      <div className="flex h-9 items-center justify-between gap-2 border-b border-[#222828] bg-[#161a1a] px-3">
        <div className="flex shrink-0 items-center gap-1.5" aria-hidden="true">
          <span className="h-2.5 w-2.5 rounded-full bg-[#ff5f57]/90" />
          <span className="h-2.5 w-2.5 rounded-full bg-[#febc2e]/90" />
          <span className="h-2.5 w-2.5 rounded-full bg-[#28c840]/90" />
        </div>

        <div className="flex h-5.5 min-w-0 max-w-[260px] flex-1 items-center justify-center rounded-lg border border-[#242a2a] bg-[#0e1111] px-2.5">
          <span className="truncate text-[10.5px] font-medium tracking-wide text-primary-soft/85">
            {url}
          </span>
        </div>

        <div className="flex shrink-0 items-center justify-end gap-1.5">
          {rightBadge ?? null}
          {onExpand ? (
            <button
              type="button"
              onClick={onExpand}
              aria-label={expandLabel}
              title={expandLabel}
              className="inline-flex h-6.5 w-6.5 items-center justify-center rounded-md border border-[#283030] bg-[#101414] text-muted transition-colors hover:border-electric-lime/70 hover:text-electric-lime cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-electric-lime"
            >
              <Maximize2 className="h-3 w-3" aria-hidden="true" />
            </button>
          ) : (
            <span
              aria-hidden="true"
              className="h-1.5 w-1.5 rounded-full bg-emerald-live/75"
            />
          )}
        </div>
      </div>

      <div className={cn('relative w-full overflow-hidden bg-[#0a0d0d]', screenClassName)}>
        <img
          src={imageSrc}
          alt={imageAlt}
          decoding="async"
          className="block h-full w-full object-contain object-center"
        />
      </div>
    </div>
  );
}

export interface AndroidPhoneFrameProps {
  imageSrc: string;
  imageAlt: string;
  className?: string;
  screenClassName?: string;
}

/**
 * Rounded Android hardware bezel matched to 390x844 mobile screenshot geometry.
 */
export function AndroidPhoneFrame({
  imageSrc,
  imageAlt,
  className,
  screenClassName = 'aspect-[390/844]',
}: AndroidPhoneFrameProps) {
  return (
    <div
      className={cn(
        'relative rounded-[28px] border-[1.5px] border-[#364040] bg-[#0a0d0d] p-2 shadow-2xl',
        className,
      )}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-3 left-1/2 z-10 flex -translate-x-1/2 items-center gap-1"
      >
        <span className="h-2 w-2 rounded-full border border-[#262d2d] bg-[#161a1a]" />
      </div>

      <div
        className={cn(
          'relative overflow-hidden rounded-[21px] bg-[#090b0b]',
          screenClassName,
        )}
      >
        <img
          src={imageSrc}
          alt={imageAlt}
          decoding="async"
          className="block h-full w-full object-contain object-center"
        />
      </div>
    </div>
  );
}
