import { createContext, type RefObject } from 'react';
import type { WaitlistPlatform } from '../types/waitlist';

export interface WaitlistFlowContextValue {
  selectedPlatform: WaitlistPlatform;
  setSelectedPlatform: (platform: WaitlistPlatform) => void;
  emailInputRef: RefObject<HTMLInputElement | null>;
  preselectPlatformAndScroll: (platform: WaitlistPlatform) => void;
}

export const WaitlistFlowContext =
  createContext<WaitlistFlowContextValue | null>(null);
