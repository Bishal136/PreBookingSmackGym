import { MotionConfig } from 'framer-motion';
import { ScrollProgressBar } from '../components/motion/MotionPrimitives';
import { useWaitlistStats } from '../hooks/useWaitlistStats';
import { AndroidAndWebShowcase } from '../sections/AndroidAndWebShowcase';
import { CoachAndUniversityPilot } from '../sections/CoachAndUniversityPilot';
import { CompleteFeatureMatrix } from '../sections/CompleteFeatureMatrix';
import { HeroWaitlistStage } from '../sections/HeroWaitlistStage';
import { PreLaunchFooter } from '../sections/PreLaunchFooter';
import { ReleaseArchitectureStrip } from '../sections/ReleaseArchitectureStrip';
import { ScreenChoreographyGallery } from '../sections/ScreenChoreographyGallery';

/**
 * Page 1 (/): Complete 7-section SMACKGYM Pre-Booking Waitlist landing experience
 * matching Penpot P04 (Desktop) & P04M (Mobile) with GPU-composited motion.
 */
export function WaitlistLandingPage() {
  const { queuedCount, refreshStats } = useWaitlistStats();

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-canvas-deep text-primary selection:bg-electric-lime selection:text-on-lime">
        <ScrollProgressBar />

        <main>
          <HeroWaitlistStage
            queuedCount={queuedCount}
            onSubscribed={() => {
              void refreshStats();
            }}
          />
          <ReleaseArchitectureStrip />
          <AndroidAndWebShowcase />
          <CompleteFeatureMatrix />
          <ScreenChoreographyGallery />
          <CoachAndUniversityPilot />
        </main>

        <PreLaunchFooter />
      </div>
    </MotionConfig>
  );
}
