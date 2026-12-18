import { useCallback, useMemo, useRef, useState, type ReactNode } from 'react';
import type { WaitlistPlatform } from '../types/waitlist';
import { WaitlistFlowContext } from './waitlistFlowStore';

export interface WaitlistFlowProviderProps {
  children: ReactNode;
  defaultPlatform?: WaitlistPlatform;
}

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function WaitlistFlowProvider({
  children,
  defaultPlatform = 'both',
}: WaitlistFlowProviderProps) {
  const [selectedPlatform, setSelectedPlatform] =
    useState<WaitlistPlatform>(defaultPlatform);
  const emailInputRef = useRef<HTMLInputElement | null>(null);

  const preselectPlatformAndScroll = useCallback(
    (platform: WaitlistPlatform) => {
      setSelectedPlatform(platform);

      const input =
        emailInputRef.current ??
        (document.getElementById('waitlist-email-input') as
          | HTMLInputElement
          | null);

      if (!input) {
        return;
      }

      if (typeof input.scrollIntoView === 'function') {
        input.scrollIntoView({
          behavior: prefersReducedMotion() ? 'auto' : 'smooth',
          block: 'center',
        });
      }

      input.focus({ preventScroll: true });
    },
    [],
  );

  const value = useMemo(
    () => ({
      selectedPlatform,
      setSelectedPlatform,
      emailInputRef,
      preselectPlatformAndScroll,
    }),
    [selectedPlatform, preselectPlatformAndScroll],
  );

  return (
    <WaitlistFlowContext.Provider value={value}>
      {children}
    </WaitlistFlowContext.Provider>
  );
}
