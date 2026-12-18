import {
  forwardRef,
  useId,
  type InputHTMLAttributes,
  type ReactNode,
} from 'react';
import { cn } from '../../utils/cn';

export type InputSurface = 'landing' | 'admin';

export interface InputFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  hint?: string;
  surface?: InputSurface;
  leftSlot?: ReactNode;
  rightSlot?: ReactNode;
  containerClassName?: string;
}

const SURFACE_CLASSES: Record<InputSurface, string> = {
  landing: 'bg-surface-input border-[#303939]',
  admin: 'bg-surface-input-admin border-[#242929]',
};

export const InputField = forwardRef<HTMLInputElement, InputFieldProps>(
  function InputField(
    {
      id,
      label,
      error,
      hint,
      surface = 'landing',
      leftSlot,
      rightSlot,
      containerClassName,
      className,
      'aria-describedby': ariaDescribedBy,
      ...rest
    },
    ref,
  ) {
    const generatedId = useId();
    const inputId = id ?? generatedId;
    const errorId = `${inputId}-error`;
    const hintId = `${inputId}-hint`;

    const hasError = Boolean(error);
    const describedByParts: string[] = [];
    if (ariaDescribedBy) {
      describedByParts.push(ariaDescribedBy);
    }
    if (hint && !hasError) {
      describedByParts.push(hintId);
    }
    if (hasError) {
      describedByParts.push(errorId);
    }

    return (
      <div className={cn('w-full', containerClassName)}>
        {label ? (
          <label
            htmlFor={inputId}
            className="mb-1.5 block text-xs font-semibold tracking-wide text-primary-soft"
          >
            {label}
          </label>
        ) : null}

        <div
          className={cn(
            'flex min-h-12 w-full items-center gap-2.5 rounded-xl border px-3.5 transition-colors duration-150 focus-within:border-electric-lime',
            SURFACE_CLASSES[surface],
            hasError &&
              'border-safety-red bg-danger-surface/60 focus-within:border-safety-red',
          )}
        >
          {leftSlot ? (
            <span className="shrink-0 inline-flex items-center text-subtle">
              {leftSlot}
            </span>
          ) : null}

          <input
            ref={ref}
            id={inputId}
            aria-invalid={hasError ? true : undefined}
            aria-describedby={
              describedByParts.length > 0 ? describedByParts.join(' ') : undefined
            }
            className={cn(
              'w-full min-w-0 bg-transparent py-2.5 text-sm text-primary placeholder:text-subtle outline-none disabled:cursor-not-allowed disabled:opacity-50',
              className,
            )}
            {...rest}
          />

          {rightSlot ? (
            <span className="shrink-0 inline-flex items-center text-muted">
              {rightSlot}
            </span>
          ) : null}
        </div>

        {hasError ? (
          <p id={errorId} role="alert" className="mt-1.5 text-xs text-safety-red">
            {error}
          </p>
        ) : hint ? (
          <p id={hintId} className="mt-1.5 text-xs text-subtle">
            {hint}
          </p>
        ) : null}
      </div>
    );
  },
);
