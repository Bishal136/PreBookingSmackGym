import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { cn } from '../../utils/cn';

export type PillChipVariant = 'default' | 'active-white' | 'active-lime-outline';
export type PillChipSize = 'sm' | 'md';

export interface PillChipProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: PillChipVariant;
  size?: PillChipSize;
  pressed?: boolean;
  leftIcon?: ReactNode;
}

const VARIANT_CLASSES: Record<PillChipVariant, string> = {
  default:
    'bg-surface-panel text-muted border border-line hover:border-subtle hover:text-primary',
  'active-white':
    'bg-primary text-canvas-deep border border-primary font-semibold',
  'active-lime-outline':
    'bg-[#182415] text-electric-lime border border-[#3d5720] font-semibold',
};

const SIZE_CLASSES: Record<PillChipSize, string> = {
  sm: 'min-h-8 px-3 py-1 text-xs',
  md: 'min-h-10 px-4 py-1.5 text-xs sm:text-sm',
};

export const PillChip = forwardRef<HTMLButtonElement, PillChipProps>(
  function PillChip(
    {
      variant = 'default',
      size = 'md',
      pressed,
      leftIcon,
      type = 'button',
      className,
      children,
      ...rest
    },
    ref,
  ) {
    return (
      <button
        ref={ref}
        type={type}
        aria-pressed={pressed}
        className={cn(
          'inline-flex items-center justify-center gap-1.5 rounded-full whitespace-nowrap transition-colors duration-150 select-none cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-electric-lime',
          VARIANT_CLASSES[variant],
          SIZE_CLASSES[size],
          className,
        )}
        {...rest}
      >
        {leftIcon ? <span className="shrink-0 inline-flex">{leftIcon}</span> : null}
        <span>{children}</span>
      </button>
    );
  },
);
