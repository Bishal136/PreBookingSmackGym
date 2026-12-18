import { cn } from '../../utils/cn';

export type SkeletonRounded = 'sm' | 'md' | 'lg' | '2xl' | 'full';

export interface SkeletonProps {
  className?: string;
  rounded?: SkeletonRounded;
}

const ROUNDED_CLASSES: Record<SkeletonRounded, string> = {
  sm: 'rounded-sm',
  md: 'rounded-md',
  lg: 'rounded-xl',
  '2xl': 'rounded-2xl',
  full: 'rounded-full',
};

export function Skeleton({ className, rounded = 'lg' }: SkeletonProps) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        'motion-safe:animate-pulse bg-surface-raised',
        ROUNDED_CLASSES[rounded],
        className,
      )}
    />
  );
}
