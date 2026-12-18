import { Fragment } from 'react';
import { Lock } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useWaitlistFlow } from '../hooks/useWaitlistFlow';
import { scrollToSection } from '../utils/scrollToSection';

const FOOTER_MOBILE_LINKS: Array<{
  label: string;
  targetId: 'android-app' | 'web-studio' | 'features' | 'waitlist-form';
}> = [
  { label: 'Android App', targetId: 'android-app' },
  { label: 'Web Studio', targetId: 'web-studio' },
  { label: 'Features', targetId: 'features' },
  { label: 'Join Waitlist', targetId: 'waitlist-form' },
];

/**
 * Section 07: Pre-Launch Footer with UK GDPR compliance line, mobile section
 * quick-jump controls (zero URL hash slugs), and discreet Staff Admin Portal link.
 */
export function PreLaunchFooter() {
  const { preselectPlatformAndScroll } = useWaitlistFlow();

  const handleJump = (
    targetId: 'android-app' | 'web-studio' | 'features' | 'waitlist-form',
  ) => {
    if (targetId === 'waitlist-form') {
      preselectPlatformAndScroll('both');
      return;
    }
    scrollToSection(targetId);
  };

  return (
    <footer className="border-t border-[#181c1c] bg-canvas-footer py-7 text-primary">
      <div className="mx-auto max-w-[1280px] px-5 sm:px-8 lg:px-10">
        <div className="mb-4 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11.5px] text-muted md:hidden">
          {FOOTER_MOBILE_LINKS.map((item, idx) => (
            <Fragment key={item.targetId}>
              {idx > 0 ? <span aria-hidden="true">&middot;</span> : null}
              <button
                type="button"
                onClick={() => handleJump(item.targetId)}
                className="cursor-pointer py-1 transition-colors hover:text-electric-lime focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-electric-lime"
              >
                {item.label}
              </button>
            </Fragment>
          ))}
        </div>

        <div className="flex flex-row items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="text-xs font-bold tracking-wide text-primary sm:text-[13.5px]">
              SMACKGYM &middot; PRE-LAUNCH WAITLIST
            </p>
            <p className="mt-1 text-[10.5px] text-subtle sm:text-xs">
              &copy; 2026 SMACKGYM Ltd &middot; London, United Kingdom &middot;
              18+ &amp; UK GDPR Compliant
            </p>
          </div>

          <Link
            to="/admin/login"
            aria-label="Staff admin sign in"
            title="Staff admin sign in"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#222828] bg-[#111414] text-subtle transition-colors hover:border-electric-lime/60 hover:bg-[#161b1b] hover:text-electric-lime focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-electric-lime"
          >
            <Lock className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </footer>
  );
}
