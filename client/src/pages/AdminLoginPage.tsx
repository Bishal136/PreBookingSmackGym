import { useState, type FormEvent } from 'react';
import { motion, MotionConfig } from 'framer-motion';
import { ArrowLeft, Eye, EyeOff } from 'lucide-react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import adminBarbellEditorialImg from '../assets/previews/admin-barbell-editorial.png';
import smackgymWordmarkImg from '../assets/previews/smackgym-wordmark.png';
import { AdminAccessHelpModal } from '../components/admin/AdminAccessHelpModal';
import { ForgotPasswordModal } from '../components/admin/ForgotPasswordModal';
import { SPRING_SNAPPY, TACTICAL_EASE } from '../components/motion/motionConfig';
import { Button, InputField, ToastBanner } from '../components/ui';
import { useAdminAuth } from '../hooks/useAdminAuth';
import { getGoogleSsoUrl, loginAdmin } from '../services/api/authApi';
import { isApiError } from '../services/api/httpClient';
import { cn } from '../utils/cn';
import { isValidEmail, normalizeEmail } from '../utils/validation';

interface RedirectState {
  from?: {
    pathname?: string;
    search?: string;
  };
}

function GoogleWorkspaceIcon() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 18 18"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <path
        d="M17.64 9.205c0-.639-.057-1.252-.164-1.841H9v3.481h4.844a4.14 4.14 0 0 1-1.796 2.716v2.259h2.908c1.702-1.567 2.684-3.875 2.684-6.615Z"
        fill="#4285F4"
      />
      <path
        d="M9 18c2.43 0 4.467-.806 5.956-2.18l-2.908-2.259c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332A8.997 8.997 0 0 0 9 18Z"
        fill="#34A853"
      />
      <path
        d="M3.964 10.71A5.41 5.41 0 0 1 3.682 9c0-.593.102-1.17.282-1.71V4.958H.957A8.996 8.996 0 0 0 0 9c0 1.452.348 2.827.957 4.042l3.007-2.332Z"
        fill="#FBBC05"
      />
      <path
        d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0A8.997 8.997 0 0 0 .957 4.958L3.964 7.29C4.672 5.163 6.656 3.58 9 3.58Z"
        fill="#EA4335"
      />
    </svg>
  );
}

function mapLoginError(error: unknown): {
  tone: 'error' | 'warning';
  message: string;
} {
  if (!isApiError(error)) {
    return {
      tone: 'error',
      message: 'Unable to reach SMACKGYM auth services. Please retry shortly.',
    };
  }

  switch (error.code) {
    case 'INVALID_CREDENTIALS':
      return {
        tone: 'error',
        message: error.message || 'Invalid work email or password.',
      };
    case 'ACCOUNT_DISABLED':
      return {
        tone: 'error',
        message:
          error.message ||
          'This staff account has been disabled. Contact operations.',
      };
    case 'SSO_NOT_AUTHORIZED':
      return {
        tone: 'error',
        message:
          error.message ||
          'Your Google account is not authorized for SMACKGYM staff access.',
      };
    case 'RATE_LIMITED':
      return {
        tone: 'warning',
        message:
          error.message ||
          'Too many sign-in attempts. Please wait a moment and try again.',
      };
    default:
      return {
        tone: error.status === 429 ? 'warning' : 'error',
        message: error.message || 'Sign-in failed. Please verify your credentials.',
      };
  }
}

/**
 * Page 2 (/admin/login): Split-screen Admin Pre-Launch Gate matching Penpot P04A.
 */
export function AdminLoginPage() {
  const { setAdmin } = useAdminAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [keepMeSignedIn, setKeepMeSignedIn] = useState(true);
  const [showPassword, setShowPassword] = useState(false);

  const [emailError, setEmailError] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [authBanner, setAuthBanner] = useState<{
    tone: 'error' | 'warning';
    message: string;
  } | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [isForgotOpen, setIsForgotOpen] = useState(false);
  const [isHelpOpen, setIsHelpOpen] = useState(false);

  const ssoErrorParam = searchParams.get('error');
  const activeBanner =
    authBanner ??
    (ssoErrorParam === 'unauthorized'
      ? {
          tone: 'error' as const,
          message:
            'Google Workspace access was declined. Only verified active @smackgym.co.uk staff accounts are authorized.',
        }
      : null);

  const dismissBanner = () => {
    setAuthBanner(null);
    if (ssoErrorParam) {
      const next = new URLSearchParams(searchParams);
      next.delete('error');
      setSearchParams(next, { replace: true });
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setAuthBanner(null);

    let hasError = false;
    if (!isValidEmail(email)) {
      setEmailError('Please enter a valid SMACKGYM work email.');
      hasError = true;
    } else {
      setEmailError(null);
    }

    if (password.trim().length === 0) {
      setPasswordError('Password is required.');
      hasError = true;
    } else {
      setPasswordError(null);
    }

    if (hasError) {
      return;
    }

    setIsSubmitting(true);

    try {
      const profile = await loginAdmin({
        email: normalizeEmail(email),
        password,
        keepMeSignedIn,
      });

      const state = location.state as RedirectState | null;
      const fromPath = state?.from?.pathname;
      const target =
        fromPath && fromPath.startsWith('/admin/') && fromPath !== '/admin/login'
          ? `${fromPath}${state?.from?.search ?? ''}`
          : '/admin/waitlist';

      setAdmin(profile);
      void navigate(target, { replace: true });
    } catch (error) {
      setAuthBanner(mapLoginError(error));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-canvas-admin text-primary selection:bg-electric-lime selection:text-on-lime">
        <div className="grid min-h-screen grid-cols-1 lg:grid-cols-[minmax(0,740fr)_1px_minmax(0,699fr)]">
          <aside
            aria-label="SMACKGYM Operations editorial panel"
            className="relative hidden flex-col justify-between overflow-hidden bg-[#171a1a] p-12 lg:flex"
          >
            <img
              src={adminBarbellEditorialImg}
              alt=""
              aria-hidden="true"
              decoding="async"
              className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgba(14,16,16,0.45)_0%,rgba(14,16,16,0.22)_42%,rgba(14,16,16,0.94)_100%)]"
            />

            <div className="relative z-10">
              <Link
                to="/"
                aria-label="SMACKGYM pre-booking waitlist"
                className="inline-flex items-center focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-electric-lime"
              >
                <img
                  src={smackgymWordmarkImg}
                  alt="SMACKGYM"
                  decoding="async"
                  className="h-[30px] w-auto object-contain"
                />
              </Link>
            </div>

            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, ease: TACTICAL_EASE }}
              className="relative z-10 max-w-[620px]"
            >
              <p className="text-[28px] font-bold leading-[1.22] tracking-[-0.02em] text-primary">
                SMACKGYM Operations.
                <span className="block">Waitlist, coaches &amp; platform.</span>
              </p>
              <p className="mt-2.5 text-[15px] text-[#cbd3d3]">
                London HQ &middot; Internal console for pre-launch and live ops.
              </p>
            </motion.div>
          </aside>

          <div
            aria-hidden="true"
            className="hidden bg-line-admin lg:block"
          />

          <main className="flex flex-col justify-between px-5 py-6 sm:px-10 sm:py-8 lg:px-12 lg:py-10">
            <header className="flex items-center justify-between gap-4 lg:justify-end">
              <Link
                to="/"
                aria-label="SMACKGYM pre-booking waitlist"
                className="inline-flex items-center lg:hidden focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-electric-lime"
              >
                <img
                  src={smackgymWordmarkImg}
                  alt="SMACKGYM"
                  decoding="async"
                  className="h-[26px] w-auto object-contain"
                />
              </Link>

              <Link
                to="/"
                className="inline-flex min-h-10 items-center gap-2 rounded-lg px-2 text-[13.5px] font-medium text-[#9ba3a3] transition-colors hover:text-electric-lime focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-electric-lime"
              >
                <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Back to waitlist</span>
              </Link>
            </header>

            <motion.section
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease: TACTICAL_EASE }}
              aria-labelledby="admin-signin-heading"
              className="mx-auto my-auto w-full max-w-[400px] py-8"
            >
              <div>
                <h1
                  id="admin-signin-heading"
                  className="text-[28px] font-bold leading-tight tracking-[-0.02em] text-primary-soft"
                >
                  Admin sign in
                </h1>
                <p className="mt-2 text-[14.5px] leading-snug text-[#9ba3a3]">
                  Use your SMACKGYM staff account to open the console.
                </p>
              </div>

              {activeBanner ? (
                <div className="mt-5">
                  <ToastBanner
                    tone={activeBanner.tone}
                    message={activeBanner.message}
                    onDismiss={dismissBanner}
                  />
                </div>
              ) : null}

              <form
                onSubmit={handleSubmit}
                noValidate
                className="mt-6 space-y-4"
              >
                <InputField
                  label="Work email"
                  surface="admin"
                  type="email"
                  name="email"
                  autoComplete="email"
                  placeholder="Enter your work email"
                  value={email}
                  error={emailError ?? undefined}
                  onChange={(event) => {
                    setEmail(event.target.value);
                    if (emailError) {
                      setEmailError(null);
                    }
                  }}
                />

                <InputField
                  label="Password"
                  surface="admin"
                  type={showPassword ? 'text' : 'password'}
                  name="password"
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  value={password}
                  error={passwordError ?? undefined}
                  onChange={(event) => {
                    setPassword(event.target.value);
                    if (passwordError) {
                      setPasswordError(null);
                    }
                  }}
                  rightSlot={
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={
                        showPassword ? 'Hide password' : 'Show password'
                      }
                      aria-pressed={showPassword}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#8a9393] transition-colors hover:text-primary cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-electric-lime"
                    >
                      {showPassword ? (
                        <Eye className="h-[18px] w-[18px]" aria-hidden="true" />
                      ) : (
                        <EyeOff
                          className="h-[18px] w-[18px]"
                          aria-hidden="true"
                        />
                      )}
                    </button>
                  }
                />

                <div className="flex items-center justify-between gap-3 pt-1">
                  <button
                    type="button"
                    role="switch"
                    aria-checked={keepMeSignedIn}
                    onClick={() => setKeepMeSignedIn((prev) => !prev)}
                    className="inline-flex min-h-8 items-center gap-2.5 text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-electric-lime"
                  >
                    <span
                      aria-hidden="true"
                      className={cn(
                        'relative inline-flex h-[22px] w-[38px] shrink-0 items-center rounded-full p-[3px] transition-colors duration-200',
                        keepMeSignedIn
                          ? 'bg-electric-lime'
                          : 'border border-line-admin bg-[#242929]',
                      )}
                    >
                      <motion.span
                        layout
                        transition={SPRING_SNAPPY}
                        className={cn(
                          'h-4 w-4 rounded-full shadow-xs',
                          keepMeSignedIn
                            ? 'ml-auto bg-canvas-admin'
                            : 'mr-auto bg-[#9ba3a3]',
                        )}
                      />
                    </span>
                    <span className="text-[13.5px] text-primary-soft">
                      Keep me signed in
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setIsForgotOpen(true)}
                    className="min-h-8 text-[13.5px] font-medium text-[#9ba3a3] transition-colors hover:text-electric-lime cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-electric-lime"
                  >
                    Forgot password?
                  </button>
                </div>

                <div className="pt-2">
                  <Button
                    type="submit"
                    variant="primary"
                    fullWidth
                    loading={isSubmitting}
                    loadingText="Signing in..."
                    className="h-[52px] rounded-full text-[15.5px] font-semibold text-canvas-admin"
                  >
                    Sign in
                  </Button>
                </div>

                <div
                  aria-hidden="true"
                  className="flex items-center gap-3.5 py-2"
                >
                  <span className="h-px flex-1 bg-line-admin" />
                  <span className="text-[12.5px] text-[#707878]">or</span>
                  <span className="h-px flex-1 bg-line-admin" />
                </div>

                <a
                  href={getGoogleSsoUrl()}
                  className="flex h-[50px] w-full items-center justify-center gap-3 rounded-full border border-line-admin bg-surface-input-admin px-5 text-[14.5px] font-semibold text-primary-soft transition-colors hover:border-subtle hover:bg-[#1e2323] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-electric-lime"
                >
                  <GoogleWorkspaceIcon />
                  <span>Continue with Google Workspace</span>
                </a>
              </form>

              <div className="mt-6 text-center">
                <button
                  type="button"
                  onClick={() => setIsHelpOpen(true)}
                  className="min-h-8 text-[13px] text-[#707878] transition-colors hover:text-primary-soft cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-electric-lime"
                >
                  Need admin access?
                </button>
              </div>
            </motion.section>

            <div aria-hidden="true" className="hidden h-4 lg:block" />
          </main>
        </div>

        {isForgotOpen ? (
          <ForgotPasswordModal
            isOpen
            defaultEmail={email}
            onClose={() => setIsForgotOpen(false)}
          />
        ) : null}

        <AdminAccessHelpModal
          isOpen={isHelpOpen}
          onClose={() => setIsHelpOpen(false)}
        />
      </div>
    </MotionConfig>
  );
}
