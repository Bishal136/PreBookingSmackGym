import { useRef } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';
import { ArrowDown } from 'lucide-react';
import androidAthleteHomeImg from '../assets/previews/android-athlete-home.png';
import heroAthleteBgImg from '../assets/previews/hero-athlete-bg.png';
import smackgymWordmarkImg from '../assets/previews/smackgym-wordmark.png';
import webAthleteHomeImg from '../assets/previews/web-athlete-home.png';
import {
  AndroidPhoneFrame,
  BrowserMockupFrame,
} from '../components/showcase/DeviceFrames';
import { Button } from '../components/ui';
import { HeroWaitlistFormCard } from '../components/waitlist/HeroWaitlistFormCard';
import { TACTICAL_EASE } from '../components/motion/motionConfig';
import { NAV_ANCHORS } from '../data/waitlistContent';
import { useWaitlistFlow } from '../hooks/useWaitlistFlow';
import { scrollToSection } from '../utils/scrollToSection';

export interface HeroWaitlistStageProps {
  queuedCount: number | null;
  onSubscribed?: () => void;
}

/**
 * Section 01: Full hero stage with pill navbar, waitlist capture card,
 * and scroll-parallax layered device previews.
 */
export function HeroWaitlistStage({
  queuedCount,
  onSubscribed,
}: HeroWaitlistStageProps) {
  const { preselectPlatformAndScroll } = useWaitlistFlow();
  const stageRef = useRef<HTMLElement | null>(null);

  const { scrollYProgress } = useScroll({
    target: stageRef,
    offset: ['start start', 'end start'],
  });

  const webParallaxY = useTransform(scrollYProgress, [0, 1], [0, -28]);
  const phoneParallaxY = useTransform(scrollYProgress, [0, 1], [0, -48]);

  return (
    <section
      ref={stageRef}
      id="hero"
      aria-label="SMACKGYM pre-launch early access"
      className="relative overflow-hidden bg-canvas-deep pb-14 pt-4 text-primary sm:pb-20 sm:pt-6"
    >
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <img
          src={heroAthleteBgImg}
          alt=""
          decoding="async"
          className="h-full w-full object-cover object-center opacity-40"
        />
        <div className="absolute inset-0 bg-[linear-gradient(90deg,#090b0b_0%,rgba(9,11,11,0.92)_46%,rgba(9,11,11,0.46)_100%)]" />
        <div className="absolute inset-x-0 bottom-0 h-56 bg-[linear-gradient(180deg,rgba(9,11,11,0)_0%,#090b0b_100%)]" />
      </div>

      <div className="relative z-10 mx-auto max-w-[1280px] px-5 sm:px-8 lg:px-10">
        <motion.header
          initial={{ opacity: 0, y: -14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: TACTICAL_EASE }}
        >
          <nav
            aria-label="Primary sections"
            className="flex h-14 items-center justify-between gap-3 rounded-[31px] border border-[#262d2d] bg-[#0e1212]/90 px-4 shadow-xl backdrop-blur-md sm:h-[62px] sm:px-5"
          >
            <button
              type="button"
              onClick={() => scrollToSection('hero')}
              className="flex items-center gap-3 text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-electric-lime"
            >
              <img
                src={smackgymWordmarkImg}
                alt="SMACKGYM"
                decoding="async"
                className="h-[26px] w-auto shrink-0 object-contain sm:h-[30px]"
              />
              <span
                aria-hidden="true"
                className="hidden h-3.5 w-px bg-[#2a3232] lg:inline-block"
              />
              <span className="hidden text-[11px] font-semibold tracking-[0.14em] text-subtle uppercase lg:inline-block">
                PRE-LAUNCH WAITLIST
              </span>
            </button>

            <div className="hidden items-center gap-6 md:flex">
              {NAV_ANCHORS.map((item) => (
                <button
                  key={item.targetId}
                  type="button"
                  onClick={() => scrollToSection(item.targetId)}
                  className="text-[13.5px] font-medium text-muted transition-colors hover:text-electric-lime cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-electric-lime"
                >
                  {item.label}
                </button>
              ))}
            </div>

            <Button
              type="button"
              variant="primary"
              size="sm"
              onClick={() => preselectPlatformAndScroll('both')}
              className="h-9 rounded-full px-3.5 text-xs font-bold sm:h-10 sm:px-4 sm:text-[13px]"
            >
              <span className="sm:hidden">Reserve access</span>
              <span className="hidden sm:inline">Reserve early access</span>
            </Button>
          </nav>
        </motion.header>

        <div className="mt-9 grid grid-cols-1 items-center gap-12 lg:mt-12 lg:grid-cols-[minmax(0,1.02fr)_minmax(0,1.12fr)] lg:gap-10">
          <div className="min-w-0">
            <motion.h1
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, ease: TACTICAL_EASE }}
              className="text-[28px] font-extrabold leading-[1.12] tracking-[-0.03em] text-primary sm:text-[42px] lg:text-[46px]"
            >
              Train smarter on Android.{' '}
              <span className="block">Coach &amp; track on Web.</span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.08, ease: TACTICAL_EASE }}
              className="mt-2.5 text-[24px] font-bold leading-[1.15] tracking-[-0.025em] text-primary-soft sm:text-[34px] lg:text-[38px]"
            >
              Pre-book your founding access.
            </motion.p>

            <motion.p
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.14, ease: TACTICAL_EASE }}
              className="mt-4 max-w-[540px] text-[13.5px] leading-relaxed text-muted sm:text-base"
            >
              Adaptive workouts, joint-safe swaps, recovery readiness, and Coach
              Studio — synced between our Android App and Web Platform. Drop your
              email for early access.
            </motion.p>

            <div className="mt-6 max-w-[564px]">
              <HeroWaitlistFormCard
                queuedCount={queuedCount}
                onSubscribed={onSubscribed}
              />
            </div>

            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.5, delay: 0.35 }}
              className="mt-5"
            >
              <button
                type="button"
                onClick={() => scrollToSection('android-app')}
                className="group inline-flex items-center gap-2.5 text-left text-xs font-medium text-muted transition-colors hover:text-primary cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-electric-lime"
              >
                <span className="inline-flex h-6 w-6 items-center justify-center rounded-full border border-electric-lime/40 bg-electric-lime/10 text-electric-lime transition-transform group-hover:translate-y-0.5 motion-safe:animate-bounce">
                  <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
                <span>
                  Scroll to explore interactive Android &amp; Web previews
                </span>
              </button>
            </motion.div>
          </div>

          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 18 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.75, delay: 0.2, ease: TACTICAL_EASE }}
            className="relative mx-auto w-full max-w-[650px] pt-2 pb-6 sm:pb-8 lg:mx-0 lg:pt-0 lg:pb-6"
          >
            <motion.div
              style={{ y: webParallaxY }}
              className="ml-auto w-[92%] sm:w-[88%]"
            >
              <BrowserMockupFrame
                url="app.smackgym.co.uk/home"
                imageSrc={webAthleteHomeImg}
                imageAlt="SMACKGYM Web Athlete Daily Hub overview"
                className="shadow-[0_32px_80px_rgba(0,0,0,0.75)]"
              />
            </motion.div>

            <motion.div
              style={{ y: phoneParallaxY }}
              whileHover={{ y: -6 }}
              transition={{ duration: 0.25 }}
              className="relative z-10 -mt-24 ml-1 w-[154px] sm:-mt-56 sm:-ml-2 sm:w-[224px] lg:-mt-64 lg:-ml-4 lg:w-[238px]"
            >
              <AndroidPhoneFrame
                imageSrc={androidAthleteHomeImg}
                imageAlt="SMACKGYM Android Athlete pocket studio screen"
                className="shadow-[0_36px_72px_rgba(0,0,0,0.85)] ring-1 ring-white/10"
              />
            </motion.div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
