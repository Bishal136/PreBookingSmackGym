import { motion } from 'framer-motion';
import {
  InteractiveSurfaceCard,
  RevealBlock,
} from '../components/motion/MotionPrimitives';
import {
  TACTICAL_EASE,
  VIEWPORT_ONCE,
} from '../components/motion/motionConfig';
import {
  ANDROID_MATRIX_FEATURES,
  WEB_MATRIX_FEATURES,
  type MatrixFeatureItem,
} from '../data/waitlistContent';

interface FeatureMatrixColumnProps {
  title: string;
  badgeLabel: string;
  items: MatrixFeatureItem[];
}

function FeatureMatrixColumn({
  title,
  badgeLabel,
  items,
}: FeatureMatrixColumnProps) {
  return (
    <InteractiveSurfaceCard className="h-full rounded-[20px] border border-line-subtle bg-surface-card p-6 sm:p-7">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1d2222] pb-4">
        <h3 className="text-lg font-bold tracking-tight text-primary sm:text-xl">
          {title}
        </h3>
        <span className="rounded-full border border-[#2a3131] bg-[#161b1b] px-3 py-1 text-[11px] font-semibold text-muted">
          {badgeLabel}
        </span>
      </div>

      <ul className="mt-2 divide-y divide-[#1b2020]">
        {items.map((feature, index) => (
          <motion.li
            key={feature.title}
            initial={{ opacity: 0, x: -10 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={VIEWPORT_ONCE}
            transition={{
              duration: 0.4,
              delay: index * 0.04,
              ease: TACTICAL_EASE,
            }}
            className="group flex items-start justify-between gap-4 py-4 transition-colors"
          >
            <div className="min-w-0">
              <p className="text-[13.5px] font-semibold text-primary-soft transition-colors group-hover:text-electric-lime sm:text-[14.5px]">
                {feature.title}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-muted sm:text-[13px]">
                {feature.description}
              </p>
            </div>

            <span className="mt-0.5 inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[#203b2f] bg-[#101e18] px-2.5 py-0.5 text-[10.5px] font-semibold text-emerald-live sm:text-[11.5px]">
              <span
                aria-hidden="true"
                className="h-1.5 w-1.5 rounded-full bg-emerald-live"
              />
              {feature.statusLabel}
            </span>
          </motion.li>
        ))}
      </ul>
    </InteractiveSurfaceCard>
  );
}

/**
 * Section 04: Dual Android + Web Launch Feature Matrix.
 */
export function CompleteFeatureMatrix() {
  return (
    <section
      id="features"
      aria-label="Complete launch feature matrix"
      className="scroll-mt-8 bg-canvas-deep py-16 text-primary sm:py-24"
    >
      <div className="mx-auto max-w-[1280px] px-5 sm:px-8 lg:px-10">
        <RevealBlock className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
          <div>
            <p className="text-[10.5px] font-bold tracking-[0.16em] text-electric-lime uppercase sm:text-[11.5px]">
              EVERYTHING LAUNCHING IN V1.0
            </p>
            <h2 className="mt-2 text-[26px] font-extrabold leading-tight tracking-[-0.025em] text-primary sm:text-[40px]">
              Everything built across Android &amp; Web.
            </h2>
          </div>

          <p className="max-w-[420px] text-[13px] leading-relaxed text-muted sm:text-[15px]">
            Reserve early access to test mobile workouts or launch your coaching
            studio first.
          </p>
        </RevealBlock>

        <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-2 lg:gap-8">
          <RevealBlock delay={0.05}>
            <FeatureMatrixColumn
              title="Android App Features"
              badgeLabel="Athlete APK · Batch #01"
              items={ANDROID_MATRIX_FEATURES}
            />
          </RevealBlock>

          <RevealBlock delay={0.12}>
            <FeatureMatrixColumn
              title="Web Platform Features"
              badgeLabel="Athletes · Coaches · Admin"
              items={WEB_MATRIX_FEATURES}
            />
          </RevealBlock>
        </div>
      </div>
    </section>
  );
}
