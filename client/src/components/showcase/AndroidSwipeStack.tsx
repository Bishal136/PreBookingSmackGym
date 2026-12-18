import { useState, type KeyboardEvent } from 'react';
import { motion, type PanInfo } from 'framer-motion';
import { ArrowRightLeft } from 'lucide-react';
import { ANDROID_SWIPE_SCREENS } from '../../data/waitlistContent';
import { cn } from '../../utils/cn';
import { SPRING_STACK } from '../motion/motionConfig';
import { AndroidPhoneFrame } from './DeviceFrames';

type SlotPosition = 'center' | 'left' | 'right';

function getSlotForIndex(index: number, activeIndex: number, total: number): SlotPosition {
  if (index === activeIndex) {
    return 'center';
  }
  const prevIndex = (activeIndex - 1 + total) % total;
  if (index === prevIndex) {
    return 'left';
  }
  return 'right';
}

const SLOT_VARIANTS: Record<
  SlotPosition,
  { x: string; y: number; scale: number; rotate: number; zIndex: number; opacity: number }
> = {
  center: { x: '0%', y: 0, scale: 1, rotate: 0, zIndex: 30, opacity: 1 },
  left: { x: '-56%', y: 20, scale: 0.85, rotate: -6, zIndex: 10, opacity: 0.88 },
  right: { x: '56%', y: 20, scale: 0.85, rotate: 6, zIndex: 20, opacity: 0.88 },
};

/**
 * Interactive 3-phone Android deck inside Section 03 with spring 3D positioning,
 * swipe gesture handling, keyboard arrow support, and click-to-focus cards.
 */
export function AndroidSwipeStack() {
  const [activeIndex, setActiveIndex] = useState(0);
  const total = ANDROID_SWIPE_SCREENS.length;
  const activeScreen = ANDROID_SWIPE_SCREENS[activeIndex];

  const cycleNext = () => {
    setActiveIndex((prev) => (prev + 1) % total);
  };

  const cyclePrev = () => {
    setActiveIndex((prev) => (prev - 1 + total) % total);
  };

  const handleDragEnd = (
    _event: MouseEvent | TouchEvent | PointerEvent,
    info: PanInfo,
  ) => {
    if (info.offset.x <= -40) {
      cycleNext();
    } else if (info.offset.x >= 40) {
      cyclePrev();
    }
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      cycleNext();
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      cyclePrev();
    }
  };

  return (
    <div
      onKeyDown={handleKeyDown}
      className="relative flex flex-col justify-between overflow-hidden rounded-3xl border border-[#d7dcd2] bg-light-stage p-5 sm:p-7"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          {ANDROID_SWIPE_SCREENS.map((screen, idx) => {
            const isActive = idx === activeIndex;
            return (
              <button
                key={screen.id}
                type="button"
                aria-pressed={isActive}
                onClick={() => setActiveIndex(idx)}
                className={cn(
                  'min-h-8 rounded-full px-3 py-1 text-[11px] font-semibold transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-dark',
                  isActive
                    ? 'bg-ink-dark text-primary shadow-xs'
                    : 'bg-white/75 text-ink-dark-muted hover:bg-white hover:text-ink-dark',
                )}
              >
                {screen.label}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={cycleNext}
          className="inline-flex min-h-8 items-center gap-1.5 rounded-full border border-[#2c3434] bg-[#0e1111] px-3 py-1 text-[11px] font-semibold text-primary transition-colors hover:border-electric-lime hover:text-electric-lime cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-dark"
        >
          <ArrowRightLeft className="h-3 w-3 text-electric-lime" aria-hidden="true" />
          <span>Interactive Swipe Stack</span>
        </button>
      </div>

      <div
        aria-roledescription="carousel"
        aria-label="Android app screens preview stack"
        className="relative mt-5 flex h-[430px] items-center justify-center sm:h-[490px]"
      >
        {ANDROID_SWIPE_SCREENS.map((screen, idx) => {
          const slot = getSlotForIndex(idx, activeIndex, total);
          const isCenter = slot === 'center';
          const target = SLOT_VARIANTS[slot];

          return (
            <motion.button
              key={screen.id}
              type="button"
              aria-label={`Preview ${screen.label} screen`}
              aria-current={isCenter ? 'true' : undefined}
              onClick={() => setActiveIndex(idx)}
              drag={isCenter ? 'x' : false}
              dragConstraints={{ left: 0, right: 0 }}
              dragElastic={0.22}
              onDragEnd={isCenter ? handleDragEnd : undefined}
              initial={false}
              animate={{
                x: target.x,
                y: target.y,
                scale: target.scale,
                rotate: target.rotate,
                opacity: target.opacity,
              }}
              whileHover={!isCenter ? { y: target.y - 8, opacity: 1 } : undefined}
              transition={SPRING_STACK}
              style={{ zIndex: target.zIndex }}
              className="absolute w-[192px] cursor-pointer rounded-[28px] text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink-dark sm:w-[222px]"
            >
              <AndroidPhoneFrame
                imageSrc={screen.image}
                imageAlt={screen.alt}
                className={cn(
                  'transition-shadow duration-200',
                  isCenter
                    ? 'shadow-[0_24px_48px_rgba(9,11,11,0.34)] ring-1 ring-electric-lime/35'
                    : 'shadow-[0_14px_28px_rgba(9,11,11,0.22)]',
                )}
              />
            </motion.button>
          );
        })}
      </div>

      <p aria-live="polite" className="mt-3 text-center text-xs font-medium text-ink-dark-muted">
        Showing <span className="font-semibold text-ink-dark">{activeScreen.label}</span> — tap any device or swipe
      </p>
    </div>
  );
}
