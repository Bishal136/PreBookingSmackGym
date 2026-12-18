import { useState, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { PLATFORM_OPTIONS } from '../../data/waitlistContent';
import { useWaitlistFlow } from '../../hooks/useWaitlistFlow';
import { isApiError } from '../../services/api/httpClient';
import { subscribeWaitlist } from '../../services/api/waitlistApi';
import { cn } from '../../utils/cn';
import { isValidEmail, normalizeEmail } from '../../utils/validation';
import { SPRING_SNAPPY, TACTICAL_EASE } from '../motion/motionConfig';
import { Button, ToastBanner } from '../ui';
import { WaitlistProofRow } from './WaitlistProofRow';

export interface HeroWaitlistFormCardProps {
  queuedCount: number | null;
  onSubscribed?: () => void;
}

/**
 * Primary Section 01 waitlist capture card synchronized with Section 03 CTAs via WaitlistFlowContext.
 */
export function HeroWaitlistFormCard({
  queuedCount,
  onSubscribed,
}: HeroWaitlistFormCardProps) {
  const { selectedPlatform, setSelectedPlatform, emailInputRef } =
    useWaitlistFlow();

  const [email, setEmail] = useState('');
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [submitState, setSubmitState] = useState<{
    tone: 'success' | 'error' | 'warning';
    message: string;
  } | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitState(null);

    if (!isValidEmail(email)) {
      setFieldError('Please enter a valid email address.');
      return;
    }

    setFieldError(null);
    setIsSubmitting(true);

    try {
      const response = await subscribeWaitlist({
        email: normalizeEmail(email),
        platform: selectedPlatform,
      });

      setEmail('');
      setSubmitState({
        tone: 'success',
        message: response.message,
      });
      onSubscribed?.();
    } catch (error) {
      if (isApiError(error)) {
        if (error.status === 429) {
          setSubmitState({
            tone: 'warning',
            message:
              error.message ||
              'Too many requests right now. Please try again in a moment.',
          });
        } else if (error.status === 400 || error.status === 422) {
          setFieldError(error.message || 'Please check your email address.');
        } else {
          setSubmitState({
            tone: 'error',
            message:
              error.message ||
              'Unable to reserve your spot right now. Please retry shortly.',
          });
        }
      } else {
        setSubmitState({
          tone: 'error',
          message: 'Network error while joining the waitlist. Please try again.',
        });
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <motion.div
      id="waitlist-form"
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, delay: 0.18, ease: TACTICAL_EASE }}
      className="rounded-[18px] border border-[#293232] bg-[#121616]/95 p-4 shadow-[0_24px_60px_rgba(0,0,0,0.55)] backdrop-blur-sm sm:p-5"
    >
      <p className="text-xs font-semibold text-primary-soft">
        Request early access for:
      </p>

      <div
        role="group"
        aria-label="Target platform selection"
        className="mt-3 flex flex-wrap items-center gap-2"
      >
        {PLATFORM_OPTIONS.map((option) => {
          const isSelected = selectedPlatform === option.value;
          return (
            <button
              key={option.value}
              type="button"
              aria-pressed={isSelected}
              onClick={() => setSelectedPlatform(option.value)}
              className={cn(
                'relative inline-flex min-h-9 items-center justify-center rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-electric-lime',
                isSelected
                  ? 'text-canvas-deep'
                  : 'border border-line bg-surface-panel text-muted hover:border-subtle hover:text-primary',
              )}
            >
              {isSelected ? (
                <motion.span
                  layoutId="hero-platform-pill"
                  transition={SPRING_SNAPPY}
                  aria-hidden="true"
                  className="absolute inset-0 rounded-full bg-primary shadow-sm"
                />
              ) : null}
              <span className="relative z-10 sm:hidden">{option.shortLabel}</span>
              <span className="relative z-10 hidden sm:inline">{option.label}</span>
            </button>
          );
        })}
      </div>

      <form onSubmit={handleSubmit} noValidate className="mt-3.5">
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-stretch">
          <div className="min-w-0 flex-1">
            <label htmlFor="waitlist-email-input" className="sr-only">
              Early access email address
            </label>
            <input
              ref={emailInputRef}
              id="waitlist-email-input"
              name="email"
              type="email"
              autoComplete="email"
              placeholder="Enter your email address..."
              value={email}
              onChange={(event) => {
                setEmail(event.target.value);
                if (fieldError) {
                  setFieldError(null);
                }
              }}
              aria-invalid={fieldError ? true : undefined}
              aria-describedby={fieldError ? 'waitlist-email-error' : undefined}
              className={cn(
                'h-12 w-full rounded-full border px-4 text-sm text-primary placeholder:text-subtle outline-none transition-colors duration-150',
                'bg-surface-input focus:border-electric-lime',
                fieldError
                  ? 'border-safety-red bg-danger-surface/60 focus:border-safety-red'
                  : 'border-[#303939]',
              )}
            />
          </div>

          <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
            <Button
              type="submit"
              variant="primary"
              size="lg"
              loading={isSubmitting}
              loadingText="Joining..."
              rightIcon={<ArrowRight className="h-4 w-4" aria-hidden="true" />}
              className="h-12 w-full rounded-full px-5 sm:w-auto"
            >
              Join Waitlist
            </Button>
          </motion.div>
        </div>

        <AnimatePresence>
          {fieldError ? (
            <motion.p
              id="waitlist-email-error"
              role="alert"
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.2 }}
              className="mt-2 text-xs font-medium text-safety-red"
            >
              {fieldError}
            </motion.p>
          ) : null}
        </AnimatePresence>

        <AnimatePresence>
          {submitState ? (
            <motion.div
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.25, ease: TACTICAL_EASE }}
              className="mt-3"
            >
              <ToastBanner
                tone={submitState.tone}
                message={submitState.message}
                onDismiss={() => setSubmitState(null)}
              />
            </motion.div>
          ) : null}
        </AnimatePresence>
      </form>

      <WaitlistProofRow queuedCount={queuedCount} />
    </motion.div>
  );
}
