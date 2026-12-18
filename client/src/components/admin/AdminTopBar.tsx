import { LogOut } from 'lucide-react';
import { Link } from 'react-router-dom';
import smackgymWordmarkImg from '../../assets/previews/smackgym-wordmark.png';
import type { AdminProfile } from '../../types/admin';

export interface AdminTopBarProps {
  admin: AdminProfile;
  onSignOut: () => void;
  isSigningOut?: boolean;
}

/**
 * 64px top bar matching Penpot P04B AdminTopBar with SMACKGYM logo -> `/`,
 * section title, staff initials chip + email, and Sign out trigger.
 */
export function AdminTopBar({
  admin,
  onSignOut,
  isSigningOut = false,
}: AdminTopBarProps) {
  return (
    <header className="border-b border-[#1e2323] bg-canvas-admin">
      <div className="mx-auto flex h-16 max-w-[1280px] items-center justify-between gap-4 px-5 sm:px-8 lg:px-10">
        <div className="flex items-center gap-3.5">
          <Link
            to="/"
            aria-label="SMACKGYM pre-booking waitlist"
            className="inline-flex items-center focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-electric-lime"
          >
            <img
              src={smackgymWordmarkImg}
              alt="SMACKGYM"
              decoding="async"
              className="h-[25px] w-auto object-contain sm:h-[27px]"
            />
          </Link>

          <span
            aria-hidden="true"
            className="h-4 w-px bg-line-admin"
          />

          <span className="text-[13.5px] font-medium text-[#9ba3a3]">
            Waitlist
          </span>
        </div>

        <div className="flex items-center gap-3 sm:gap-4">
          <div className="flex items-center gap-2.5">
            <span
              aria-hidden="true"
              className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-[#2a3030] bg-[#1a1f1f] text-[10.5px] font-semibold text-[#cfd6d6]"
            >
              {admin.initials}
            </span>
            <span className="hidden text-[13px] text-[#9ba3a3] sm:inline">
              {admin.email}
            </span>
          </div>

          <button
            type="button"
            disabled={isSigningOut}
            onClick={onSignOut}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-lg px-2.5 py-1 text-[13px] font-medium text-[#9ba3a3] transition-colors hover:bg-[#181c1c] hover:text-primary cursor-pointer disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-electric-lime"
          >
            <span>Sign out</span>
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </header>
  );
}
