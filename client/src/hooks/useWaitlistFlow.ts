import { useContext } from 'react';
import {
  WaitlistFlowContext,
  type WaitlistFlowContextValue,
} from '../app/waitlistFlowStore';

export function useWaitlistFlow(): WaitlistFlowContextValue {
  const ctx = useContext(WaitlistFlowContext);
  if (!ctx) {
    throw new Error(
      'useWaitlistFlow must be used inside a WaitlistFlowProvider',
    );
  }
  return ctx;
}
