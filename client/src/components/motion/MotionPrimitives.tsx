import type { ReactNode } from 'react';
import { motion, useScroll, useSpring } from 'framer-motion';
import { cn } from '../../utils/cn';
import {
  SPRING_SNAPPY,
  STAGGER_CONTAINER_VARIANTS,
  STAGGER_ITEM_VARIANTS,
  TACTICAL_EASE,
  VIEWPORT_ONCE,
} from './motionConfig';

export interface RevealBlockProps {
  children: ReactNode;
  className?: string;
  delay?: number;
  yOffset?: number;
  immediate?: boolean;
}

/**
 * GPU-composited entrance block using opacity + translateY without layout reflow.
 */
export function RevealBlock({
  children,
  className,
  delay = 0,
  yOffset = 22,
  immediate = false,
}: RevealBlockProps) {
  if (immediate) {
    return (
      <motion.div
        initial={{ opacity: 0, y: yOffset }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay, ease: TACTICAL_EASE }}
        className={className}
      >
        {children}
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: yOffset }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={VIEWPORT_ONCE}
      transition={{ duration: 0.6, delay, ease: TACTICAL_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export interface StaggerGridProps {
  children: ReactNode;
  className?: string;
}

export function StaggerGrid({ children, className }: StaggerGridProps) {
  return (
    <motion.div
      variants={STAGGER_CONTAINER_VARIANTS}
      initial="hidden"
      whileInView="visible"
      viewport={VIEWPORT_ONCE}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export interface StaggerItemProps {
  children: ReactNode;
  className?: string;
}

export function StaggerItem({ children, className }: StaggerItemProps) {
  return (
    <motion.div variants={STAGGER_ITEM_VARIANTS} className={className}>
      {children}
    </motion.div>
  );
}

export interface InteractiveSurfaceCardProps {
  children: ReactNode;
  className?: string;
}

export function InteractiveSurfaceCard({
  children,
  className,
}: InteractiveSurfaceCardProps) {
  return (
    <motion.div
      whileHover={{ y: -4 }}
      transition={SPRING_SNAPPY}
      className={cn('will-change-transform', className)}
    >
      {children}
    </motion.div>
  );
}

/**
 * Razor-thin top scroll indicator driven cleanly on compositor transform scaleX.
 */
export function ScrollProgressBar() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 240,
    damping: 30,
    restDelta: 0.001,
  });

  return (
    <motion.div
      aria-hidden="true"
      style={{ scaleX }}
      className="fixed top-0 right-0 left-0 z-50 h-0.5 origin-left bg-electric-lime pointer-events-none"
    />
  );
}
