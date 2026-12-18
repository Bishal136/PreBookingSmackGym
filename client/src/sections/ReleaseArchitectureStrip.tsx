import {
  StaggerGrid,
  StaggerItem,
} from '../components/motion/MotionPrimitives';
import { RELEASE_PILLARS } from '../data/waitlistContent';
import { cn } from '../utils/cn';

/**
 * Section 02: Four-pillar pre-launch release architecture band.
 */
export function ReleaseArchitectureStrip() {
  return (
    <section
      aria-label="Release architecture pillars"
      className="border-y border-[#1b2121] bg-canvas-band text-primary"
    >
      <div className="mx-auto max-w-[1280px] px-5 sm:px-8 lg:px-10">
        <StaggerGrid className="grid grid-cols-1 divide-y divide-[#1f2626] sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4 lg:divide-x">
          {RELEASE_PILLARS.map((pillar) => (
            <StaggerItem
              key={pillar.kicker}
              className="group relative py-7 sm:px-5 sm:py-8 lg:first:pl-0 lg:last:pr-0"
            >
              <span
                aria-hidden="true"
                className="mb-3 block h-0.5 w-8 origin-left scale-x-75 rounded-full bg-[#2a3333] transition-transform duration-300 group-hover:scale-x-100 group-hover:bg-electric-lime"
              />
              <p
                className={cn(
                  'text-[10.5px] font-bold tracking-[0.16em] uppercase sm:text-[11px]',
                  pillar.kickerColorClass,
                )}
              >
                {pillar.kicker}
              </p>
              <h2 className="mt-2 text-[16px] font-bold tracking-tight text-primary sm:text-[17px]">
                {pillar.title}
              </h2>
              <p className="mt-2 text-[13px] leading-relaxed text-muted sm:text-[13.5px]">
                {pillar.description}
              </p>
            </StaggerItem>
          ))}
        </StaggerGrid>
      </div>
    </section>
  );
}
