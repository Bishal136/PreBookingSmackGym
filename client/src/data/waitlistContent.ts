import androidActivePlayerImg from '../assets/previews/android-active-player.png';
import androidDailyFuelImg from '../assets/previews/android-daily-fuel.png';
import androidRecoveryImg from '../assets/previews/android-recovery.png';
import androidSomethingHurtsImg from '../assets/previews/android-something-hurts.png';
import webAthleteHomeImg from '../assets/previews/web-athlete-home.png';
import webCinemaPlayerImg from '../assets/previews/web-cinema-player.png';
import webCoachBuilderImg from '../assets/previews/web-coach-builder.png';
import webCoachDiffsImg from '../assets/previews/web-coach-diffs.png';
import webCoachHomeImg from '../assets/previews/web-coach-home.png';
import type {
  OrganisationType,
  RosterSize,
  WaitlistPlatform,
} from '../types/waitlist';

export interface NavAnchorItem {
  label: string;
  targetId: 'android-app' | 'web-studio' | 'features' | 'live-screens';
}

export const NAV_ANCHORS: NavAnchorItem[] = [
  { label: 'Android App', targetId: 'android-app' },
  { label: 'Web Studio', targetId: 'web-studio' },
  { label: 'All Features', targetId: 'features' },
  { label: 'Live Screens', targetId: 'live-screens' },
];

export const PLATFORM_OPTIONS: Array<{
  value: WaitlistPlatform;
  label: string;
  shortLabel: string;
}> = [
  { value: 'android', label: 'Android App', shortLabel: 'Android' },
  { value: 'web', label: 'Web Platform', shortLabel: 'Web' },
  { value: 'both', label: 'Both · Android + Web', shortLabel: 'Both · Android + Web' },
];

export const ORGANISATION_OPTIONS: Array<{
  value: OrganisationType;
  label: string;
  shortLabel: string;
}> = [
  { value: 'solo_coach', label: 'Solo Coach', shortLabel: 'Solo Coach' },
  { value: 'gym_club', label: 'Gym / Club', shortLabel: 'Gym / Club' },
  { value: 'uk_university', label: 'UK University', shortLabel: 'University' },
];

export const ROSTER_SIZE_OPTIONS: Array<{
  value: RosterSize;
  label: string;
  shortLabel: string;
}> = [
  { value: '1_25', label: '1–25 athletes', shortLabel: '1–25' },
  { value: '25_100', label: '25–100', shortLabel: '25–100' },
  { value: '100_plus', label: '100+ campus', shortLabel: '100+ campus' },
];

export interface ArchitecturePillar {
  kicker: string;
  kickerColorClass: string;
  title: string;
  description: string;
}

export const RELEASE_PILLARS: ArchitecturePillar[] = [
  {
    kicker: '01 · ANDROID APP',
    kickerColorClass: 'text-[#C7FF00]',
    title: 'Athlete Training Player',
    description:
      'Offline-first sets & rest timers, 1080p form loops, 1-tap joint swaps, and daily recovery.',
  },
  {
    kicker: '02 · WEB PLATFORM',
    kickerColorClass: 'text-[#34D399]',
    title: 'Athlete Analytics Hub',
    description:
      'Full desktop workout view, 12-week PR & adherence charts, AI Fuel Coach, and GDPR export.',
  },
  {
    kicker: '03 · WEB STUDIO',
    kickerColorClass: 'text-[#F5F7F7]',
    title: 'Coach & Squad Studio',
    description:
      'Publish programmes, monitor consented cohorts, propose plan swaps, and keep 85% net.',
  },
  {
    kicker: '04 · LIVE PREVIEW',
    kickerColorClass: 'text-[#F59E0B]',
    title: 'Built for Fast Flow',
    description:
      'Smooth transitions, instant feedback, and interactive previews across mobile and desktop.',
  },
];

export interface ShowcaseHighlight {
  title: string;
  description: string;
}

export const ANDROID_HIGHLIGHTS: ShowcaseHighlight[] = [
  {
    title: 'Active Workout Player',
    description:
      'Switch Coach Video and 3D Loop, log kg/reps & auto-start rest timer.',
  },
  {
    title: 'Something Hurts Safety Hold',
    description:
      'Flag shoulder or knee pain — swaps to Landmine Press immediately.',
  },
  {
    title: 'Daily Fuel & AI Fuel Coach',
    description:
      'Macro rings, hydration +250ml taps & quick dinner suggestions.',
  },
  {
    title: 'Morning Readiness Check-In',
    description:
      "Adapts today's intensity to sleep & soreness (100% Article 9 private).",
  },
];

export const WEB_HIGHLIGHTS: ShowcaseHighlight[] = [
  {
    title: 'Cinema Desktop Player & PR Analytics',
    description: 'Widescreen workout mode, 12-week volume trends, and Export Data.',
  },
  {
    title: 'Visual Coach Course Builder',
    description:
      'Drag-and-drop workouts, custom setup cues, and instant mobile publish.',
  },
  {
    title: 'Proposal-Only Plan Adjustments',
    description: 'Coaches suggest swaps; athletes review and accept in 1 tap.',
  },
  {
    title: '85% Coach Net + @*.ac.uk Campus SSO',
    description:
      'Automated UK VAT invoices, direct bank transfers, and bulk university seats.',
  },
];

export interface AndroidScreenCard {
  id: string;
  label: string;
  image: string;
  alt: string;
}

export const ANDROID_SWIPE_SCREENS: AndroidScreenCard[] = [
  {
    id: 'active-player',
    label: 'Active Player',
    image: androidActivePlayerImg,
    alt: 'SMACKGYM Android Active Workout Player screen',
  },
  {
    id: 'something-hurts',
    label: 'Something Hurts',
    image: androidSomethingHurtsImg,
    alt: 'SMACKGYM Android Something Hurts Safety Hold screen',
  },
  {
    id: 'daily-fuel',
    label: 'Daily Fuel',
    image: androidDailyFuelImg,
    alt: 'SMACKGYM Android Daily Fuel and AI Fuel Coach screen',
  },
];

export interface WebViewTab {
  id: 'coach-home' | 'course-builder' | 'athlete-hub';
  label: string;
  badge: string;
  url: string;
  summary: string;
  highlights: readonly string[];
  image: string;
  alt: string;
}

export const WEB_VIEW_TABS: WebViewTab[] = [
  {
    id: 'coach-home',
    label: 'Coach Home',
    badge: 'Coach Studio',
    url: 'studio.smackgym.co.uk',
    summary:
      'Live roster KPIs, shoulder/knee safety alerts, and monthly Stripe payouts in one view.',
    highlights: [
      '42 consented athletes',
      'Safety hold triage',
      '90% net Stripe payouts',
    ],
    image: webCoachHomeImg,
    alt: 'SMACKGYM Web Coach Studio Home dashboard',
  },
  {
    id: 'course-builder',
    label: 'Course Builder',
    badge: 'Programme Authoring',
    url: 'studio.smackgym.co.uk/builder',
    summary:
      'Build multi-week programmes, upload 1080p coach videos, and link safe exercise swaps.',
    highlights: [
      '420+ movement library',
      'Custom coaching cues',
      'Instant mobile publish',
    ],
    image: webCoachBuilderImg,
    alt: 'SMACKGYM Web Visual Coach Course Builder',
  },
  {
    id: 'athlete-hub',
    label: 'Athlete Hub',
    badge: 'Athlete Desktop',
    url: 'app.smackgym.co.uk/home',
    summary:
      'Track today’s session, readiness ring, daily protein goal, and AI Fuel Coach prompts.',
    highlights: [
      '84 Readiness score',
      'Coach course notes',
      'AI Fuel Coach dinner ideas',
    ],
    image: webAthleteHomeImg,
    alt: 'SMACKGYM Web Athlete Daily Hub',
  },
];

export interface MatrixFeatureItem {
  title: string;
  description: string;
  statusLabel: string;
}

export const ANDROID_MATRIX_FEATURES: MatrixFeatureItem[] = [
  {
    title: 'Guided Workout & 1080p 3D Form Loops',
    description:
      'Switch coach video and 3D exercise loops seamlessly with setup cues.',
    statusLabel: 'Live Beta',
  },
  {
    title: 'Offline Session Caching & Auto Rest Timer',
    description:
      'Log weights, reps, RPE and PRs reliably with zero gym Wi-Fi.',
    statusLabel: 'Live Beta',
  },
  {
    title: 'Non-Bypassable Safety Holds',
    description:
      'Tap "Something Hurts" to pause timers and swap overhead or joint-stressing lifts.',
    statusLabel: 'Live Beta',
  },
  {
    title: '1-Tap Kit Swaps (Barbell, DB, Bodyweight)',
    description:
      'Full rack taken? Condense your session to dumbbells or bodyweight in 1 tap.',
    statusLabel: 'Live Beta',
  },
  {
    title: 'Daily Fuel, Macros & AI Fuel Coach',
    description:
      'Log protein, carbs, hydration (+250ml), and ask AI for post-training meal ideas.',
    statusLabel: 'Live Beta',
  },
  {
    title: 'Morning Readiness Check-In & Private Vault',
    description:
      'Slide sleep and soreness scores; fasting & cycle notes stay Article 9 private.',
    statusLabel: 'Live Beta',
  },
];

export const WEB_MATRIX_FEATURES: MatrixFeatureItem[] = [
  {
    title: 'Desktop Athlete Hub & Progress Analytics',
    description:
      'Cinema workout player, 12-week volume & adherence heatmaps, and GDPR data export.',
    statusLabel: 'Live Beta',
  },
  {
    title: 'Coach Course Builder & 428+ Video Library',
    description:
      'Structure weeks, drag-and-drop exercises, upload coach videos, and publish to mobile.',
    statusLabel: 'Live Beta',
  },
  {
    title: 'Consented Athlete Passport & Cohorts',
    description:
      'Group varsity or 1-on-1 athletes cleanly while keeping peer profiles privacy-isolated.',
    statusLabel: 'Live Beta',
  },
  {
    title: 'Proposal-Only Plan Adjustments',
    description:
      'Send visual exercise swaps or load tapers; athletes accept before plans change.',
    statusLabel: 'Live Beta',
  },
  {
    title: 'Keep 85% Net · UK VAT & Bank Transfers',
    description:
      'Submit UK bank details for direct payouts and automated HMRC UK VAT invoices.',
    statusLabel: 'Live Beta',
  },
  {
    title: 'University SAML SSO & Admin Verification',
    description:
      'Instant @*.ac.uk campus seat claiming plus UKSCA/CIMSPA coach verification.',
    statusLabel: 'Live Beta',
  },
];

export interface GalleryCardSpec {
  id: string;
  title: string;
  platformBadge: string;
  subtitle: string;
  highlight: string;
  specs: readonly string[];
  kind: 'web' | 'android';
  url?: string;
  image: string;
  alt: string;
}

export const CHOREOGRAPHY_GALLERY: GalleryCardSpec[] = [
  {
    id: 'web-cinema-player',
    title: 'Web Cinema Player',
    platformBadge: 'Web · Athlete',
    subtitle: 'Widescreen follow-along sets with live cues & rest timer',
    highlight: 'Follow-along timer & crisp cues',
    specs: [
      'Coach Video / 3D Loop toggle',
      'Auto-rest 1:30 timer on set log',
      'Keyboard shortcuts & Something Hurts safety',
    ],
    kind: 'web',
    url: 'app.smackgym.co.uk',
    image: webCinemaPlayerImg,
    alt: 'SMACKGYM Web Cinema Player widescreen view',
  },
  {
    id: 'android-recovery',
    title: 'Android Recovery',
    platformBadge: 'Android · Privacy',
    subtitle: 'Daily sleep, soreness & readiness check-in',
    highlight: 'Auto-adapts daily training load',
    specs: [
      '84 Readiness score · Full load cleared',
      '1-tap Sleep, Soreness, Energy & Stress',
      'Article 9 private fasting & cycle lock',
    ],
    kind: 'android',
    image: androidRecoveryImg,
    alt: 'SMACKGYM Android Morning Recovery check-in screen',
  },
  {
    id: 'coach-plan-diffs',
    title: 'Coach Plan Diffs',
    platformBadge: 'Web · Coach Studio',
    subtitle: 'Propose joint-safe exercise swaps with full context',
    highlight: 'Review & approve in one tap',
    specs: [
      'Visual before/after sets, reps & load diff',
      'Respects athlete shoulder/knee safety holds',
      'Plan updates only after athlete approval',
    ],
    kind: 'web',
    url: 'studio.smackgym.co.uk',
    image: webCoachDiffsImg,
    alt: 'SMACKGYM Coach Plan Diffs proposal interface',
  },
  {
    id: 'android-player',
    title: 'Android Player',
    platformBadge: 'Android · Offline',
    subtitle: 'Log weights, reps & PR progression between sets',
    highlight: 'Works offline with PR tracking',
    specs: [
      'Live +2.5 kg PR indicator on working sets',
      'Auto-rest 1:30 trigger & Kit Swap access',
      'Dedicated Something Hurts safety hold trigger',
    ],
    kind: 'android',
    image: androidActivePlayerImg,
    alt: 'SMACKGYM Android offline workout player',
  },
];

export const PILOT_PERKS = [
  '85% net payouts',
  '@*.ac.uk SAML SSO',
  '1-on-1 studio setup',
] as const;
