import { Check } from 'lucide-react';
import pilotBannerBgImg from '../assets/previews/pilot-banner-bg.png';
import { RevealBlock } from '../components/motion/MotionPrimitives';
import { PartnerPilotFormPanel } from '../components/waitlist/PartnerPilotFormPanel';
import { PILOT_PERKS } from '../data/waitlistContent';

/**
 * Section 06: Coaches, Clubs & UK Universities Partner Pilot banner card.
 */
export function CoachAndUniversityPilot() {
  return (
    <section
      id="partner-pilot"
      aria-label="Coaches, clubs, and UK university partner pilot"
      className="scroll-mt-8 bg-canvas-deep py-14 text-primary sm:py-20"
    >
      <div className="mx-auto max-w-[1280px] px-5 sm:px-8 lg:px-10">
        <RevealBlock className="relative overflow-hidden rounded-[26px] border border-[#2f392a] bg-[#121616] shadow-2xl">
          <div aria-hidden="true" className="pointer-events-none absolute inset-0">
            <img
              src={pilotBannerBgImg}
              alt=""
              decoding="async"
              className="h-full w-full object-cover object-center opacity-40"
            />
            <div className="absolute inset-0 bg-[linear-gradient(95deg,rgba(9,11,11,0.94)_0%,rgba(12,16,15,0.86)_48%,rgba(9,11,11,0.84)_100%)]" />
          </div>

          <div className="relative z-10 grid grid-cols-1 items-center gap-8 p-6 sm:p-10 lg:grid-cols-[minmax(0,1.04fr)_minmax(0,1fr)] lg:gap-12 lg:p-12">
            <div>
              <p className="text-[10.5px] font-bold tracking-[0.16em] text-electric-lime uppercase sm:text-[11.5px]">
                COACHES, CLUBS &amp; UK UNIVERSITIES
              </p>
              <h2 className="mt-2.5 text-[26px] font-extrabold leading-[1.15] tracking-[-0.025em] text-primary sm:text-[42px]">
                Launch your studio{' '}
                <span className="block">or campus pilot.</span>
              </h2>
              <p className="mt-4 max-w-[520px] text-[13px] leading-relaxed text-primary-soft/85 sm:text-[15px]">
                Apply for founding Coach Studio onboarding or bulk @*.ac.uk SAML
                SSO campus seats. Get Course Builder access, UKSCA verification,
                and 85% net payouts.
              </p>

              <div className="mt-6 flex flex-wrap gap-2.5">
                {PILOT_PERKS.map((perk) => (
                  <span
                    key={perk}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#2a3926] bg-[#111912]/90 px-3 py-1.5 text-xs font-medium text-primary-soft"
                  >
                    <Check
                      className="h-3.5 w-3.5 shrink-0 text-electric-lime"
                      aria-hidden="true"
                    />
                    {perk}
                  </span>
                ))}
              </div>
            </div>

            <PartnerPilotFormPanel />
          </div>
        </RevealBlock>
      </div>
    </section>
  );
}
