import { motion } from 'framer-motion';
import { Check, Maximize2 } from 'lucide-react';
import type { GalleryCardSpec } from '../../data/waitlistContent';
import { SPRING_SNAPPY } from '../motion/motionConfig';
import { AndroidPhoneFrame, BrowserMockupFrame } from './DeviceFrames';
import type { ScreenInspectorItem } from './ScreenInspectorModal';

export interface GalleryPreviewCardProps {
  item: GalleryCardSpec;
  onInspect?: (item: ScreenInspectorItem) => void;
}

/**
 * Balanced single-row Section 05 preview card with uniform stage heights
 * across wide Web dashboards (1.42fr) and tall Android phone frames (1fr).
 */
export function GalleryPreviewCard({
  item,
  onInspect,
}: GalleryPreviewCardProps) {
  const isWeb = item.kind === 'web';

  const handleOpenInspect = () => {
    onInspect?.({
      title: item.title,
      description: item.subtitle,
      kind: item.kind,
      url: item.url,
      image: item.image,
      alt: item.alt,
      highlights: item.specs,
    });
  };

  return (
    <motion.article
      whileHover={{ y: -4 }}
      transition={SPRING_SNAPPY}
      className="group flex h-full min-w-0 flex-col overflow-hidden rounded-[20px] border border-line-subtle bg-surface-card transition-colors duration-200 hover:border-line"
    >
      {isWeb ? (
        <div className="relative flex flex-col justify-between border-b border-line-subtle bg-[#0a0d0d] p-3 lg:h-[346px]">
          <div className="transition-transform duration-300 ease-out group-hover:scale-[1.015]">
            <BrowserMockupFrame
              url={item.url ?? 'smackgym.co.uk'}
              imageSrc={item.image}
              imageAlt={item.alt}
              onExpand={handleOpenInspect}
              expandLabel={`Inspect ${item.title} full screen`}
              className="w-full"
            />
          </div>

          <ul className="mt-3 space-y-1.5 border-t border-[#181d1d] pt-3">
            {item.specs.slice(0, 2).map((spec) => (
              <li
                key={spec}
                className="flex items-center gap-2 text-[11.5px] leading-snug text-primary-soft/85"
              >
                <span
                  aria-hidden="true"
                  className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-electric-lime/15 text-electric-lime"
                >
                  <Check className="h-2.5 w-2.5 stroke-[2.6]" />
                </span>
                <span className="truncate">{spec}</span>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <div className="relative flex items-center justify-center overflow-hidden border-b border-line-subtle bg-[radial-gradient(circle_at_center,rgba(199,255,0,0.08),#0a0d0d_72%)] p-3 lg:h-[346px]">
          <button
            type="button"
            onClick={handleOpenInspect}
            aria-label={`Inspect ${item.title} full screen`}
            title={`Inspect ${item.title} full screen`}
            className="absolute top-2.5 right-2.5 z-10 inline-flex h-7 w-7 items-center justify-center rounded-lg border border-[#283030] bg-[#121616]/90 text-muted transition-colors hover:border-electric-lime/70 hover:text-electric-lime cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-electric-lime"
          >
            <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={handleOpenInspect}
            aria-label={`Open full preview of ${item.title}`}
            className="cursor-pointer rounded-[28px] transition-transform duration-300 ease-out group-hover:scale-[1.02] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-electric-lime"
          >
            <AndroidPhoneFrame
              imageSrc={item.image}
              imageAlt={item.alt}
              className="w-[176px] sm:w-[164px] lg:w-[144px] xl:w-[154px]"
            />
          </button>
        </div>
      )}

      <div className="flex flex-1 flex-col p-4 sm:p-4.5">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center rounded-full border border-[#26302a] bg-[#121815] px-2.5 py-0.5 text-[10.5px] font-semibold text-emerald-live">
            {item.platformBadge}
          </span>

          <button
            type="button"
            onClick={handleOpenInspect}
            className="text-[11px] font-semibold text-muted transition-colors hover:text-electric-lime cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-electric-lime"
          >
            Full view &rarr;
          </button>
        </div>

        <h3 className="mt-2.5 truncate text-[15px] font-bold text-primary">
          {item.title}
        </h3>
        <p className="mt-1 text-xs leading-relaxed text-muted">
          {item.subtitle}
        </p>
        <p className="mt-auto pt-3 text-[11.5px] font-semibold text-electric-lime">
          {item.highlight}
        </p>
      </div>
    </motion.article>
  );
}
