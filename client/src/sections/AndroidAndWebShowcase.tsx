import { ArrowRight, Check } from 'lucide-react';
import {
  RevealBlock,
  StaggerGrid,
  StaggerItem,
} from '../components/motion/MotionPrimitives';
import { AndroidSwipeStack } from '../components/showcase/AndroidSwipeStack';
import { WebBrowserTabs } from '../components/showcase/WebBrowserTabs';
import { Button } from '../components/ui';
import { ANDROID_HIGHLIGHTS, WEB_HIGHLIGHTS } from '../data/waitlistContent';
import { useWaitlistFlow } from '../hooks/useWaitlistFlow';

/**
 * Section 03: Light editorial dual-platform showcase (#F4F5F1 canvas) with
 * Android Swipe Stack, Web View Tabs, and pre-selection CTA triggers back to Hero.
 */
export function AndroidAndWebShowcase() {
  const { preselectPlatformAndScroll } = useWaitlistFlow();

  return (
    <section
      aria-label="Android and Web interactive product showcase"
      className="bg-light-canvas py-16 text-ink-dark sm:py-24"
    >
      <div className="mx-auto max-w-[1280px] px-5 sm:px-8 lg:px-10">
        <div
          id="android-app"
          className="scroll-mt-8 grid grid-cols-1 items-center gap-10 lg:grid-cols-[minmax(0,492fr)_minmax(0,732fr)] lg:gap-12"
        >
          <RevealBlock>
            <p className="text-[11px] font-bold tracking-[0.16em] text-ink-dark-kicker uppercase">
              ANDROID APP &middot; ATHLETE POCKET STUDIO
            </p>
            <h2 className="mt-2.5 text-[26px] font-extrabold leading-[1.15] tracking-[-0.025em] text-ink-dark sm:text-[38px]">
              Designed for the gym floor.{' '}
              <span className="block">Fast even with zero signal.</span>
            </h2>
            <p className="mt-4 text-[14px] leading-relaxed text-ink-dark-muted sm:text-[15.5px]">
              Every mobile screen is crafted for one-thumb logging between sets.
              Offline caching keeps workouts running smoothly in basement gyms.
            </p>

            <StaggerGrid className="mt-7 space-y-4">
              {ANDROID_HIGHLIGHTS.map((item) => (
                <StaggerItem key={item.title} className="flex items-start gap-3">
                  <span
                    aria-hidden="true"
                    className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-ink-dark text-electric-lime"
                  >
                    <Check className="h-3 w-3 stroke-[2.6]" />
                  </span>
                  <div>
                    <h3 className="text-sm font-bold text-ink-dark sm:text-[14.5px]">
                      {item.title}
                    </h3>
                    <p className="mt-0.5 text-xs leading-relaxed text-ink-dark-muted sm:text-[13.5px]">
                      {item.description}
                    </p>
                  </div>
                </StaggerItem>
              ))}
            </StaggerGrid>

            <div className="mt-8">
              <Button
                type="button"
                variant="dark"
                size="lg"
                onClick={() => preselectPlatformAndScroll('android')}
                rightIcon={
                  <ArrowRight className="h-4 w-4 text-electric-lime" aria-hidden="true" />
                }
                className="rounded-full px-6"
              >
                Pre-book Android early access
              </Button>
            </div>
          </RevealBlock>

          <RevealBlock delay={0.1}>
            <AndroidSwipeStack />
          </RevealBlock>
        </div>

        <hr className="my-14 border-light-line sm:my-20" />

        <div
          id="web-studio"
          className="scroll-mt-8 grid grid-cols-1 items-center gap-10 lg:grid-cols-[minmax(0,732fr)_minmax(0,492fr)] lg:gap-12"
        >
          <RevealBlock delay={0.08} className="order-2 lg:order-1">
            <WebBrowserTabs />
          </RevealBlock>

          <RevealBlock className="order-1 lg:order-2">
            <p className="text-[11px] font-bold tracking-[0.16em] text-ink-dark-kicker uppercase">
              WEB PLATFORM &middot; ATHLETES, COACHES &amp; UNIVERSITIES
            </p>
            <h2 className="mt-2.5 text-[26px] font-extrabold leading-[1.15] tracking-[-0.025em] text-ink-dark sm:text-[38px]">
              Full desktop studio.{' '}
              <span className="block">Athlete Hub + Coach Studio.</span>
            </h2>
            <p className="mt-4 text-[14px] leading-relaxed text-ink-dark-muted sm:text-[15.5px]">
              While athletes train fast on Android, coaches design courses with
              428+ 3D form loops, inspect consented progress, and send 1-tap Plan
              Proposals from desktop.
            </p>

            <StaggerGrid className="mt-7 space-y-4">
              {WEB_HIGHLIGHTS.map((item) => (
                <StaggerItem key={item.title} className="flex items-start gap-3">
                  <span
                    aria-hidden="true"
                    className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-ink-dark text-primary"
                  >
                    <Check className="h-3 w-3 stroke-[2.6]" />
                  </span>
                  <div>
                    <h3 className="text-sm font-bold text-ink-dark sm:text-[14.5px]">
                      {item.title}
                    </h3>
                    <p className="mt-0.5 text-xs leading-relaxed text-ink-dark-muted sm:text-[13.5px]">
                      {item.description}
                    </p>
                  </div>
                </StaggerItem>
              ))}
            </StaggerGrid>

            <div className="mt-8">
              <Button
                type="button"
                variant="primary"
                size="lg"
                onClick={() => preselectPlatformAndScroll('web')}
                rightIcon={<ArrowRight className="h-4 w-4" aria-hidden="true" />}
                className="rounded-full px-6 shadow-sm"
              >
                Pre-book Web early access
              </Button>
            </div>
          </RevealBlock>
        </div>
      </div>
    </section>
  );
}
