import { useState, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { ORGANISATION_OPTIONS, ROSTER_SIZE_OPTIONS } from '../../data/waitlistContent';
import { isApiError } from '../../services/api/httpClient';
import { submitPartnerPilot } from '../../services/api/waitlistApi';
import type { OrganisationType, RosterSize } from '../../types/waitlist';
import { cn } from '../../utils/cn';
import { isValidEmail, normalizeEmail } from '../../utils/validation';
import { SPRING_SNAPPY, TACTICAL_EASE } from '../motion/motionConfig';
import { Button, ToastBanner } from '../ui';

/**
 * Interactive multi-step organisation & roster partner pilot form inside Section 06.
 */
export function PartnerPilotFormPanel() {
  const [organisationType, setOrganisationType] =
    useState<OrganisationType>('solo_coach');
  const [rosterSize, setRosterSize] = useState<RosterSize>('1_25');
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
      setFieldError('Please enter a valid coach or university email address.');
      return;
    }

    setFieldError(null);
    setIsSubmitting(true);

    try {
      const response = await submitPartnerPilot({
        email: normalizeEmail(email),
        organisationType,
        rosterSize,
      });

      setEmail('');
      setSubmitState({
        tone: 'success',
        message: response.message,
      });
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
          setFieldError(error.message || 'Please check your partner email address.');
        } else {
          setSubmitState({
            tone: 'error',
            message:
              error.message ||
              'Unable to submit your onboarding request right now.',
          });
        }
      } else {
        setSubmitState({
          tone: 'error',
          message: 'Network error while submitting request. Please retry.',
        });
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="rounded-[18px] border border-[#272f2f] bg-[#0b0e0e]/95 p-5 shadow-2xl backdrop-blur-xs sm:p-6">
      <form onSubmit={handleSubmit} noValidate>
        <div>
          <p className="text-xs font-semibold text-primary-soft">
            1. Organisation type
          </p>
          <div
            role="group"
            aria-label="Organisation type"
            className="mt-2.5 flex flex-wrap gap-2"
          >
            {ORGANISATION_OPTIONS.map((opt) => {
              const isSelected = organisationType === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => setOrganisationType(opt.value)}
                  className={cn(
                    'relative inline-flex min-h-9 items-center justify-center rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-electric-lime',
                    isSelected
                      ? 'text-canvas-deep'
                      : 'border border-[#272f2f] bg-[#141919] text-muted hover:border-subtle hover:text-primary',
                  )}
                >
                  {isSelected ? (
                    <motion.span
                      layoutId="pilot-org-pill"
                      transition={SPRING_SNAPPY}
                      aria-hidden="true"
                      className="absolute inset-0 rounded-full bg-primary"
                    />
                  ) : null}
                  <span className="relative z-10 sm:hidden">{opt.shortLabel}</span>
                  <span className="relative z-10 hidden sm:inline">{opt.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-4">
          <p className="text-xs font-semibold text-primary-soft">
            2. Active athlete roster size
          </p>
          <div
            role="group"
            aria-label="Active athlete roster size"
            className="mt-2.5 flex flex-wrap gap-2"
          >
            {ROSTER_SIZE_OPTIONS.map((opt) => {
              const isSelected = rosterSize === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => setRosterSize(opt.value)}
                  className={cn(
                    'relative inline-flex min-h-9 items-center justify-center rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-electric-lime',
                    isSelected
                      ? 'text-electric-lime'
                      : 'border border-[#272f2f] bg-[#141919] text-muted hover:border-subtle hover:text-primary',
                  )}
                >
                  {isSelected ? (
                    <motion.span
                      layoutId="pilot-roster-pill"
                      transition={SPRING_SNAPPY}
                      aria-hidden="true"
                      className="absolute inset-0 rounded-full border border-[#3d5720] bg-[#182415]"
                    />
                  ) : null}
                  <span className="relative z-10 sm:hidden">{opt.shortLabel}</span>
                  <span className="relative z-10 hidden sm:inline">{opt.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-4">
          <label htmlFor="partner-pilot-email" className="sr-only">
            Partner coach or university email address
          </label>
          <div
            className={cn(
              'flex h-12 items-center gap-2 rounded-xl border bg-surface-input px-3.5 transition-colors duration-150 focus-within:border-electric-lime',
              fieldError
                ? 'border-safety-red bg-danger-surface/60 focus-within:border-safety-red'
                : 'border-[#303939]',
            )}
          >
            <input
              id="partner-pilot-email"
              name="partnerEmail"
              type="email"
              autoComplete="email"
              placeholder="coach@university.ac.uk"
              value={email}
              onChange={(event) => {
                setEmail(event.target.value);
                if (fieldError) {
                  setFieldError(null);
                }
              }}
              aria-invalid={fieldError ? true : undefined}
              aria-describedby={fieldError ? 'partner-pilot-error' : undefined}
              className="w-full min-w-0 bg-transparent text-sm text-primary placeholder:text-subtle outline-none"
            />
            <span className="shrink-0 rounded-full border border-[#242c2c] bg-[#121616] px-2.5 py-0.5 text-[11px] font-medium text-subtle">
              Pilot intake
            </span>
          </div>

          <AnimatePresence>
            {fieldError ? (
              <motion.p
                id="partner-pilot-error"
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
        </div>

        <motion.div
          whileHover={{ scale: 1.015 }}
          whileTap={{ scale: 0.985 }}
          className="mt-4"
        >
          <Button
            type="submit"
            variant="primary"
            size="lg"
            fullWidth
            loading={isSubmitting}
            loadingText="Submitting request..."
            rightIcon={<ArrowRight className="h-4 w-4" aria-hidden="true" />}
            className="rounded-xl"
          >
            Request Partner Onboarding
          </Button>
        </motion.div>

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
    </div>
  );
}
