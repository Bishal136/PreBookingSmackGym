import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2 } from 'lucide-react';
import { formatQueueCountBadge } from '../../utils/formatters';
import { TACTICAL_EASE } from '../motion/motionConfig';

export interface WaitlistProofRowProps {
  queuedCount: number | null;
}

/**
 * Live pre-launch social proof row beneath the Hero waitlist form.
 * Always displays at least the 1,420+ founding baseline and transitions smoothly
 * when real queued count surpasses the threshold.
 */
export function WaitlistProofRow({ queuedCount }: WaitlistProofRowProps) {
  const formattedCount = formatQueueCountBadge(queuedCount);

  return (
    <div className="mt-3.5 flex items-center gap-2 text-xs text-muted">
      <CheckCircle2
        className="h-3.5 w-3.5 shrink-0 text-emerald-live"
        aria-hidden="true"
      />
      <p className="leading-snug">
        <AnimatePresence mode="wait">
          <motion.span
            key={formattedCount}
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.14, ease: TACTICAL_EASE }}
            className="inline-block font-semibold text-primary-soft"
          >
            {formattedCount}
          </motion.span>
        </AnimatePresence>{' '}
        <span className="hidden sm:inline">
          athletes &amp; UKSCA coaches queued &middot; No spam &middot; £0 Starter Week unlocked
        </span>
        <span className="sm:hidden">
          queued &middot; No spam &middot; £0 Starter Week unlocked
        </span>
      </p>
    </div>
  );
}
