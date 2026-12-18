import { useState } from 'react';
import {
  RevealBlock,
  StaggerGrid,
  StaggerItem,
} from '../components/motion/MotionPrimitives';
import { GalleryPreviewCard } from '../components/showcase/GalleryPreviewCard';
import {
  ScreenInspectorModal,
  type ScreenInspectorItem,
} from '../components/showcase/ScreenInspectorModal';
import { CHOREOGRAPHY_GALLERY } from '../data/waitlistContent';

/**
 * Section 05: Single-row asymmetric 4-card product showcase across Web & Android.
 */
export function ScreenChoreographyGallery() {
  const [inspectedItem, setInspectedItem] =
    useState<ScreenInspectorItem | null>(null);

  return (
    <section
      id="live-screens"
      aria-label="Live Android and Web screen gallery"
      className="scroll-mt-8 bg-canvas-band py-16 text-primary sm:py-24"
    >
      <div className="mx-auto max-w-[1360px] px-5 sm:px-8 lg:px-10">
        <RevealBlock className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
          <div>
            <p className="text-[10.5px] font-bold tracking-[0.16em] text-electric-lime uppercase sm:text-[11.5px]">
              PRODUCT PREVIEW &middot; ANDROID &amp; WEB
            </p>
            <h2 className="mt-2 text-[26px] font-extrabold leading-tight tracking-[-0.025em] text-primary sm:text-[38px]">
              Designed to feel effortless in the gym.
            </h2>
          </div>

          <p className="max-w-[440px] text-[13px] leading-relaxed text-muted sm:text-[14.5px]">
            High-contrast mobile and desktop screens built for quick glances
            between sets — tap any preview to inspect full size.
          </p>
        </RevealBlock>

        <StaggerGrid className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-[minmax(0,1.42fr)_minmax(0,1fr)_minmax(0,1.42fr)_minmax(0,1fr)] lg:gap-5">
          {CHOREOGRAPHY_GALLERY.map((item) => (
            <StaggerItem key={item.id} className="h-full min-w-0">
              <GalleryPreviewCard item={item} onInspect={setInspectedItem} />
            </StaggerItem>
          ))}
        </StaggerGrid>
      </div>

      <ScreenInspectorModal
        item={inspectedItem}
        onClose={() => setInspectedItem(null)}
      />
    </section>
  );
}
