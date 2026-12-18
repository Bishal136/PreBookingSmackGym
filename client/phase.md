# Frontend Build Roadmap — SMACKGYM Pre-Booking Waitlist (`client/phase.md`)

> **Builder Skill:** Follow `.agents/skills/frontend-phase-builder/SKILL.md` strictly: **Roadmap First, Code Second** and **One Page = One Phase** with a hard verification + user approval checkpoint at the end of every phase.  
> **Stack:** React `19.3.1`, Vite `8.4.3`, TypeScript `~7.0.2`, Tailwind CSS v4 (`@tailwindcss/vite` `^4.3.5`), `oxlint` `^1.97.0` (existing in `client/`) + `react-router-dom`, `lucide-react`, Vitest + React Testing Library (proposed).  
> **Design Style:** High-contrast dark tactical editorial (`#090B0B` / `#0E1010` / `#121515`) paired with Electric Lime (`#C7FF00`) primary CTAs, Emerald (`#34D399`) live indicators, and a crisp light editorial showcase band (`#F4F5F1`).  
> **Design Source:** Penpot Page `05 · Pre-Booking Waitlist` → `RowHeader · 01 Pre-Booking Waitlist` (`P04`, `P04M`, `P04A`, `P04B`).  
> **Architecture & Backend Spec:** [Architecture.md](../Architecture.md) & [server/phase.md](../server/phase.md) (`/api/v1/waitlist/*`, `/api/v1/auth/*`, `/api/v1/admin/subscribers/*`).

---

## Master Phase Checklist

- [x] **Phase 0:** Discovery, Penpot Design Audit, Folder Architecture & Master Page Roadmap
- [x] **Phase 1:** Project Foundation, Penpot Asset Export, Design Tokens, Typed API Client & Core UI Primitives
- [x] **Phase 2:** App Shell, Routing, Auth Guard, Waitlist Flow Context & 404/Error Fallbacks
- [x] **Phase 3:** Page 1 — Pre-Booking Waitlist Single-Page Site (`/`) (`P04` Desktop `1440px` & `P04M` Mobile `390px`)
- [x] **Phase 4:** Page 2 — Admin Login Pre-Launch Gate (`/admin/login`) (`P04A` `1440px` + responsive)
- [x] **Phase 5:** Page 3 — Waitlist Admin Dashboard (`/admin/waitlist`) (`P04B` `1440px` + responsive)
- [ ] **Phase 6:** Final Cross-Page QA, Accessibility, Live Backend Integration & Production Build

---

## Master Phase Table

| Phase | Target | Route | Key Sections & Features | Status |
| :--- | :--- | :--- | :--- | :--- |
| **Phase 0** | Planning & Roadmap | — | Penpot `P04`/`P04M`/`P04A`/`P04B` audit, token map, folder tree, API contract alignment | **Done** |
| **Phase 1** | Foundation & Design System | — | Penpot image exports, Tailwind v4 `@theme` tokens, `Inter`/`Anton`/`Oswald` fonts, `services/api/`, `ui/` primitives | **Done** |
| **Phase 2** | App Shell & Routing | `*` | `AppRouter` (lazy `/admin/*`), `AdminAuthGuard`, `WaitlistFlowContext`, `NotFoundPage`, `ErrorBoundary` | **Done** |
| **Phase 3** | Pre-Booking Landing Page | `/` | Sections 01–07 (`HeroWaitlistStage`, `ReleaseArchitectureStrip`, `AndroidAndWebShowcase`, `CompleteFeatureMatrix`, `ScreenChoreographyGallery`, `CoachAndUniversityPilot`, `PreLaunchFooter`), Swipe Stack & Tab Switcher | **Done** |
| **Phase 4** | Admin Login Gate | `/admin/login` | Split-screen `EditorialPanel` + `AdminSignInColumn`, password toggle, `Keep me signed in`, `Forgot password?`, Google Workspace SSO, `Back to waitlist` | **Done** |
| **Phase 5** | Waitlist Admin Console | `/admin/waitlist` | `AdminTopBar`, `MetricStrip`, `FilterToolbar`, `SubscribersTable`, row `Invite`/`Resend`, bulk `Copy emails` & `Export CSV`, server pagination | **Done** |
| **Phase 6** | QA, A11y & Integration | All | Full E2E navigation, WCAG AA & keyboard check, `prefers-reduced-motion`, Penpot visual diff, `lint` + `typecheck` + `test` + `build` | Pending |

---

## Client Folder Architecture

Aligned with [Architecture.md](../Architecture.md) Section 2:

```text
client/
├── index.html                           # [Existing] Add Inter, Anton, Oswald fonts & SMACKGYM metadata
├── package.json                         # [Existing] Add react-router-dom, lucide-react + Vitest/RTL devDeps
├── vite.config.ts                       # [Existing] Add /api -> http://localhost:5000 dev proxy
├── tsconfig.app.json                    # [Existing] Strict browser TypeScript config
├── .oxlintrc.json                       # [Existing] Oxlint React + TypeScript rules
├── public/                              # [Existing] Static favicons & SVG icons
└── src/
    ├── main.tsx                         # [Existing] ReactDOM root entry
    ├── App.tsx                          # [Existing] Root shell rendering ErrorBoundary + WaitlistFlow + AppRouter
    ├── index.css                        # [Existing] Tailwind CSS v4 + Penpot @theme tokens + font utility rules
    ├── assets/previews/                 # [Proposed] Exported Penpot imagery & device mockup screenshots (WebP/PNG)
    ├── app/                             # [Proposed] AppRouter, AdminAuthContext, AdminAuthGuard, WaitlistFlowContext
    ├── pages/                           # [Proposed] WaitlistLandingPage.tsx, AdminLoginPage.tsx, WaitlistAdminPage.tsx, NotFoundPage.tsx
    ├── sections/                        # [Proposed] Landing sections 01–07 matching Penpot P04 & P04M
    ├── components/
    │   ├── ui/                          # [Proposed] Button, PillChip, InputField, StatusDot, ToastBanner, Modal, Skeleton
    │   ├── waitlist/                    # [Proposed] HeroWaitlistFormCard, WaitlistProofRow, PartnerPilotFormPanel
    │   ├── showcase/                    # [Proposed] DeviceFrames, AndroidSwipeStack, WebBrowserTabs, GalleryPreviewCard
    │   └── admin/                       # [Proposed] AdminTopBar, MetricStrip, FilterToolbar, SubscribersTable, PaginationBar
    ├── hooks/                           # [Proposed] useWaitlistStats, useAdminSubscribers, useDebouncedValue
    ├── data/                            # [Proposed] Typed static content (pillars, Android/Web features, gallery cards)
    ├── services/api/                    # [Proposed] httpClient, waitlistApi, authApi, adminSubscribersApi
    ├── types/                           # [Proposed] waitlist.ts, admin.ts, api.ts
    └── utils/                           # [Proposed] clipboard.ts, formatters.ts, validation.ts
```

---

## Global Frontend Standards

1. **Penpot Design Fidelity:** Use exact Penpot library colors (`Canvas` `#101212`, `Surface` `#1A1D1D`, `Surface Raised` `#222626`, `Line` `#2E3434`, `Primary` `#FFFFFF`, `Muted` `#A1A8A8`, `Subtle` `#7D8585`, `Electric Lime` `#C7FF00`, `Lime Press` `#B0E000`, `On Lime` `#101212`, `Success` `#22C55E`, `Safety Red` `#FF4B4B`, `Clinical Red` `#D92D20`, `Danger Surface` `#2A1314`, `Warning` `#F5A524`, `Info` `#5EB4FF`) plus screen surfaces (`#090B0B`, `#0C0F0F`, `#0E1010`, `#121515`, `#141717`, `#F4F5F1`, `#E8EBE4`, `#34D399`).
2. **Real Copy Only:** Use exact SMACKGYM copy from Penpot `P04`/`P04M`/`P04A`/`P04B` (`Train smarter on Android. Coach & track on Web.`, `Pre-book your founding access.`, `18+ & UK GDPR Compliant`, etc.)—never Lorem Ipsum.
3. **Complete UI States:** Every interactive page/component implements Default, Hover/Focus (`40px–48px` tap targets), Loading (spinner/skeleton), Empty, Validation/API Error, and Success states.
4. **Zero Direct `fetch` in Components:** All HTTP calls go exclusively through `client/src/services/api/` using `credentials: 'include'`.
5. **Responsive Discipline:** Zero horizontal overflow across `390px` (Mobile), `768px` (Tablet), and `1440px` (Desktop).
6. **Code Hygiene:** Pass `npm --prefix client run lint` (`oxlint`), `tsc -b`, unit/component tests, and `vite build` at every phase gate.

---

## Phase 1: Foundation, Penpot Asset Export, Design Tokens & Core UI Primitives

**Goal:** Set up client routing/icon/test packages, export real visuals from Penpot, map all Penpot design tokens in Tailwind v4, implement typed API clients matching `server/`, and build the reusable `ui/` component library.

### Tasks
- [x] **Task 1.1: Dependencies, Vite Proxy & Fonts (`package.json`, `vite.config.ts`, `index.html`)**
  - Install runtime packages: `react-router-dom`, `lucide-react`.
  - Install test devDependencies: `vitest`, `@testing-library/react`, `@testing-library/jest-dom`, `@testing-library/user-event`, `jsdom`.
  - Add `test` script (`vitest run`) to `client/package.json` and `vitest.config.ts`.
  - Configure Vite dev proxy in `client/vite.config.ts`: forward `/api` to `http://localhost:5000` (`changeOrigin: true`).
  - Update `client/index.html` with `<title>SMACKGYM · Pre-Booking Waitlist</title>`, meta description, and Google Fonts (`Inter`, `Anton`, `Oswald`).

- [x] **Task 1.2: Penpot Visual Asset Export & Tailwind v4 `@theme` Tokens (`src/assets/previews/`, `src/index.css`)**
  - Export real Penpot image fills via Penpot MCP (`export_shape` `mode: 'fill'`) into `client/src/assets/previews/`:
    - Hero athlete backdrop (`HeroPhoto` `7245392a-8345-8078-8009-1c644ebfd1d4`)
    - Hero Web & Android preview screenshots (`7245392a-8345-8078-8009-1c644ebfd1d8`, `7245392a-8345-8078-8009-1c644ec00cfd`)
    - Android showcase 3 screens (`Something Hurts`, `Active Player`, `Daily Fuel`)
    - Web showcase screens (`Coach Studio Home`, `Coach Course Builder`, plus Athlete Hub view)
    - Gallery 4 preview fills (`Web Cinema Player`, `Android Recovery`, `Coach Plan Diffs`, `Android Player`)
    - Section 06 banner photo (`CtaBgPhoto` `7245392a-8345-8078-8009-1c644eb7db80`)
    - `P04A` editorial barbell photo (`Photo / gym_overhead_barbell` `7245392a-8345-8078-8009-1c6450a92955`) and `SMACKGYM` wordmark/icon
  - Configure `client/src/index.css` with Tailwind CSS v4 `@theme` tokens mapping all 16 Penpot library colors, screen surface tokens, radii (`4px`–`31px`), font families (`--font-sans: 'Inter'`, `--font-display: 'Anton'`, `--font-condensed: 'Oswald'`), and smooth scroll + reduced-motion defaults.

- [x] **Task 1.3: Types, Static Domain Data, Utilities & Typed API Client**
  - Create `src/types/waitlist.ts` (`WaitlistPlatform`, `OrganisationType`, `RosterSize`, `WaitlistStatsResponse`, `WaitlistSubmitResponse`) and `src/types/admin.ts` (`AdminProfile`, `SubscriberTab`, `PlatformFilter`, `SubscriberRow`, `SubscribersDashboardData`, `InviteDispatchResponse`).
  - Create `src/data/waitlistContent.ts` containing exact Penpot copy for the 4 Release Architecture pillars (`01 · ANDROID APP`..`04 · LIVE PREVIEW`), 6 Android features (`Live Beta`), 6 Web features (`Live Beta`), and 4 Gallery items.
  - Create `src/utils/validation.ts`, `src/utils/formatters.ts` (UTC/UK display format matching `17 Dec 2026, 14:22` and `1,428` locale formatting), and `src/utils/clipboard.ts`.
  - Create `src/services/api/httpClient.ts` (`ApiError`, `credentials: 'include'`, JSON + CSV helpers), `waitlistApi.ts`, `authApi.ts`, and `adminSubscribersApi.ts` (including `exportCsvUrl(query)`).

- [x] **Task 1.4: Core UI Primitives & Unit Tests (`src/components/ui/`)**
  - Build `Button.tsx` (`primary` Electric Lime `#C7FF00` on `#090B0B`, `secondary` dark `#1A1D1D` bordered, `dark` `#0A0C0C` for light bands, `ghost`; loading spinner + disabled state), `PillChip.tsx` (`default`, `active-white`, `active-lime-outline`), `InputField.tsx` (label, dark `#0A0D0D`/`#171A1A` surface, error border `#FF4B4B`, optional right slot for password eye icon), `StatusDot.tsx`, `ToastBanner.tsx`, `Modal.tsx` (Escape/backdrop close + focus trap), and `Skeleton.tsx`.
  - Write unit tests for `httpClient`, `formatters`, `Button`, and `InputField`.

**Checkpoint Gate 1:** Run `npm --prefix client run lint && npm --prefix client test && npm --prefix client run build` and **stop for user approval**.

---

## Phase 2: App Shell, Routing, Auth Guard & Fallbacks

**Goal:** Wire the SPA router, lazy-loaded admin split, session auth guard, cross-section waitlist platform selection state, and 404/Error boundaries.

### Tasks
- [x] **Task 2.1: Contexts & Resilience Boundaries (`src/app/`, `src/pages/NotFoundPage.tsx`)**
  - `WaitlistFlowContext.tsx`: Holds selected `WaitlistPlatform` (`'android' | 'web' | 'both'`, default `'both'`), exposes `preselectPlatformAndScroll(platform)` to focus `#waitlist-email-input` cleanly when `Section 03` CTAs or Navbar `"Reserve early access"` are clicked.
  - `AdminAuthContext.tsx` & `AdminAuthGuard.tsx`: Hydrates session once via `authApi.me()`, exposes `admin`, `isLoading`, `setAdmin`, `logout`, and redirects unauthenticated visitors on `/admin/waitlist` to `/admin/login`.
  - `GlobalErrorBoundary.tsx` & `NotFoundPage.tsx`: Dark `#090B0B` branded recovery views with `"Back to waitlist"` link (`/`).

- [x] **Task 2.2: Router & Root Shell (`src/app/AppRouter.tsx`, `src/App.tsx`)**
  - Routes:
    - `/` → `WaitlistLandingPage` (placeholder shell until Phase 3)
    - `/admin/login` → lazy-loaded `AdminLoginPage` (placeholder shell until Phase 4; redirects to `/admin/waitlist` if already signed in)
    - `/admin/waitlist` → lazy-loaded `WaitlistAdminPage` wrapped in `AdminAuthGuard` (placeholder shell until Phase 5)
    - `*` → `NotFoundPage`
  - Add router & `AdminAuthGuard` tests verifying unauthenticated redirect `/admin/waitlist` → `/admin/login` and authenticated bypass.

**Checkpoint Gate 2:** Run `npm --prefix client run lint && npm --prefix client test && npm --prefix client run build` and **stop for user approval**.

---

## Phase 3: Page 1 — Pre-Booking Waitlist Single-Page Site (`/`) (`P04` & `P04M`)

**Goal:** Build the complete, responsive 7-section pre-launch landing page matching Penpot `P04` (`1440px`) and `P04M` (`390px`) pixel-for-pixel, wired to `/api/v1/waitlist/*`.

### 6-Step Page Execution
1. **Page Blueprint:** Single scrollable dark/light editorial page (`Section 01` dark hero `#090B0B` → `Section 02` 4-pillar strip `#0C0F0F` → `Section 03` light showcase `#F4F5F1` → `Section 04` feature matrix `#090B0B` → `Section 05` screen gallery `#0C0F0F` → `Section 06` partner pilot banner `#090B0B` → `Section 07` footer `#070909`).
2. **Page Subcomponents:**
   - `components/waitlist/HeroWaitlistFormCard.tsx`: `PlatformSelector` pills (`Android App` / `Web Platform` / `Both · Android + Web`; compact labels `Android` / `Web` / `Both · Android + Web` on `< 640px`), email input (`Enter your email address...`), `Join Waitlist →` button, live `WaitlistProofRow` (`1,420+ athletes & UKSCA coaches queued · No spam · £0 Starter Week unlocked`, dynamically rendering rounded floor or live count once `stats.queuedCount > 1420`).
   - `components/waitlist/PartnerPilotFormPanel.tsx`: Step 1 `Organisation type` chips (`Solo Coach`, `Gym / Club`, `UK University`), Step 2 `Active athlete roster size` chips (`1–25 athletes`, `25–100`, `100+ campus`), email field (`coach@university.ac.uk`), `Request Partner Onboarding →` button.
   - `components/showcase/DeviceFrames.tsx`: Reusable `BrowserMockupFrame` (`UrlPill` + window dots) and `AndroidPhoneFrame` (`CameraHole` bezel).
   - `components/showcase/AndroidSwipeStack.tsx`: Interactive 3-phone stack (`Something Hurts`, `Active Player`, `Daily Fuel`) where clicking/swiping brings any phone card to the front with smooth stagger transition and `Interactive Swipe Stack` pill.
   - `components/showcase/WebBrowserTabs.tsx`: Interactive tab switcher (`Coach Home` | `Course Builder` | `Athlete Hub`) transitioning layered desktop screenshots and updating the `UrlPill` (`studio.smackgym.co.uk`, `studio.smackgym.co.uk/builder`, `app.smackgym.co.uk/home`).
   - `components/showcase/GalleryPreviewCard.tsx`: Asymmetric web (`368px`) & mobile (`228px`) preview cards for `Section 05`.
3. **Full Page Assembly (`src/sections/` + `src/pages/WaitlistLandingPage.tsx`):**
   - `HeroWaitlistStage.tsx` (`SinglePageNavbar` desktop pill / mobile header, headline stack, `HeroWaitlistFormCard`, `KineticScrollCue`, `HeroWebFrame` + `HeroAndroidFrame` + `KineticFloatBadge`).
   - `ReleaseArchitectureStrip.tsx` (4 pillars with `1px` dividers on mobile).
   - `AndroidAndWebShowcase.tsx` (`#android-app` & `#web-studio`, light `#F4F5F1` canvas, CTA buttons pre-selecting platform & scrolling to `#waitlist-form`).
   - `CompleteFeatureMatrix.tsx` (`#features`, 2 cards: `Android App Features` + `Web Platform Features`, 6 `Live Beta` rows each).
   - `ScreenChoreographyGallery.tsx` (`#live-screens`, 4-card strip).
   - `CoachAndUniversityPilot.tsx` (`#partner-pilot`, `CtaBgPhoto` + scrim + perks + `PartnerPilotFormPanel`).
   - `PreLaunchFooter.tsx` (`SMACKGYM · PRE-LAUNCH WAITLIST`, copyright & UK GDPR notice, mobile section jump links, discreet `Footer · Admin Login Button` lock button linking to `/admin/login`).
4. **Complete UI States:** Client + server validation messages (`422`), loading spinners during `POST /subscribe` and `POST /partner-pilot`, duplicate-safe confirmation banner, rate-limit `429` error state.
5. **Multi-Device Responsiveness:** Verify `390px` (`P04M` layout order & stack spacing), `768px`, and `1440px` (`P04`) with zero horizontal overflow.
6. **Tests & Route Wiring:** Component/integration tests for platform pre-selection from Section 03, hero waitlist submit, partner pilot submit, swipe stack & web tab switching, and lock button navigation to `/admin/login`.

**Checkpoint Gate 3:** Run `npm --prefix client run lint && npm --prefix client test && npm --prefix client run build` and **stop for user approval**.

---

## Phase 4: Page 2 — Admin Login Pre-Launch Gate (`/admin/login`) (`P04A`)

**Goal:** Build the split-screen staff authentication gate matching Penpot `P04A` (`1440 × 844`), wired to `/api/v1/auth/login`, `/api/v1/auth/forgot-password`, and `/api/v1/auth/google`.

### 6-Step Page Execution
1. **Page Blueprint:** Left `EditorialPanel` (`740px` on desktop with `gym_overhead_barbell`, gradient scrim, `SMACKGYM` wordmark, `"SMACKGYM Operations. Waitlist, coaches & platform."`, `"London HQ · Internal console for pre-launch and live ops."`, stacked/hidden cleanly on mobile `< 1024px`) | `1px` `SplitDivider` `#242929` | Right `#0E1010` sign-in column (`BackToWaitlistLink` `← Back to waitlist` top-right, `400px` centered `AdminSignInColumn`).
2. **Page Subcomponents:**
   - `ForgotPasswordModal.tsx` (triggered by `Forgot password?`, submits `POST /api/v1/auth/forgot-password` and displays generic confirmation message).
   - `AdminAccessHelpModal.tsx` (triggered by `Need admin access?`, explains `@smackgym.co.uk` Google Workspace provisioning / operations contact).
3. **Full Page Assembly (`src/pages/AdminLoginPage.tsx`):**
   - `Work email` + `Password` (with show/hide `Eye` / `EyeOff` button), `Keep me signed in` toggle switch (`#C7FF00` active track), primary `#C7FF00` `Sign in` button, `or` hairline divider, `Continue with Google Workspace` button linking to `/api/v1/auth/google`.
   - Reads `?error=unauthorized` query param from failed Google Workspace OAuth callback and displays clear error banner.
   - Navigates to `/admin/waitlist` on successful login (and auto-redirects if `AdminAuthContext` already holds an active session).
4. **Complete UI States:** Empty/invalid field errors, `Sign in` loading spinner, `401 INVALID_CREDENTIALS`, `403 ACCOUNT_DISABLED`, `403 SSO_NOT_AUTHORIZED`, `429 RATE_LIMITED`.
5. **Multi-Device Responsiveness:** Clean centered `400px` form on `390px` mobile and `768px` tablet; exact 740/700 split on `1440px`.
6. **Tests & Route Wiring:** Test credential login (`keepMeSignedIn` toggle), password visibility toggle, `?error=unauthorized` display, forgot-password flow, and `Back to waitlist` link.

**Checkpoint Gate 4:** Run `npm --prefix client run lint && npm --prefix client test && npm --prefix client run build` and **stop for user approval**.

---

## Phase 5: Page 3 — Waitlist Admin Dashboard (`/admin/waitlist`) (`P04B`)

**Goal:** Build the protected `Subscribers` management console matching Penpot `P04B` (`1440 × 844`), wired to `/api/v1/admin/subscribers/*` and `/api/v1/auth/logout`.

### 6-Step Page Execution
1. **Page Blueprint:** `64px` `AdminTopBar` (`SMACKGYM | Waitlist` left, avatar initials + staff email + `Sign out` right) over `#0E1010` canvas with `1280px` max-width `MainContent` (`PageHeaderRow`, 4-column `MetricStrip`, `FilterToolbar`, `SubscribersTable`, `TableFooterRow`).
2. **Page Subcomponents (`src/components/admin/`):**
   - `AdminTopBar.tsx` (`SMACKGYM` wordmark navigates to `/`, displays `admin.initials` + `admin.email`, `Sign out` triggers `authApi.logout()` and navigates to `/admin/login`).
   - `MetricStrip.tsx` (4-cell horizontal metric bar on `#141717`: `Total sign-ups` + `+N today` in `#34D399`, `Waitlist`, `Partner pilots`, `Invites sent`).
   - `FilterToolbar.tsx` (4 filter pills with live counts `All`, `Waitlist`, `Partners`, `Invited`; debounced `Search email...` input; `All platforms` select dropdown covering `All platforms`, `Android`, `Web`, `Android + Web`, `1–25 seats`, `25–100 seats`, `100+ seats`).
   - `SubscribersTable.tsx` (Header select-all checkbox + per-row checkboxes; columns `EMAIL`, `TYPE`, `ACCESS`, `JOINED`, `STATUS` with dot indicator, `ACTION` with `Invite` on `Waiting` rows and `Resend` on `Invited` rows).
   - `PaginationBar.tsx` (`Showing X–Y of N` + `Previous`, numbered pages with ellipsis, `Next`).
3. **Full Page Assembly (`src/pages/WaitlistAdminPage.tsx` + `src/hooks/useAdminSubscribers.ts`):**
   - Coordinates server-backed filter state (`tab`, `platform`, debounced `search`, `page`, `limit=7`), row selection (`selectedIds`), `Copy emails` (`adminSubscribersApi.copyEmails` -> `navigator.clipboard.writeText`), `Export CSV` (triggers download via `adminSubscribersApi.exportCsvUrl`, scoping to `selectedIds` when >= 1 row is checked or active filters when 0 rows are checked), and per-row `Invite` / `Resend` mutations refreshing metrics & tab counts cleanly.
4. **Complete UI States:** Loading skeleton rows + KPI shimmer, Empty search/filter state with `"Reset filters"` button, Per-row loading spinner during `Invite`/`Resend`, `429 RESEND_COOLDOWN` warning toast, `Copy emails` `"Copied N emails"` confirmation toast, `401` auto-redirect to `/admin/login`.
5. **Multi-Device Responsiveness:** 2x2 KPI stack on `< 768px`, wrapping toolbar controls, horizontal scroll container (`overflow-x-auto`) or stacked mobile subscriber cards on `390px`.
6. **Tests & Route Wiring:** Component/integration tests for KPI rendering, tab & search filtering, checkbox-scoped `Copy emails` / `Export CSV`, `Invite` -> `Invited` transition, `429` cooldown toast, and `Sign out`.

**Checkpoint Gate 5:** Run `npm --prefix client run lint && npm --prefix client test && npm --prefix client run build` and **stop for user approval**.

---

## Phase 6: Final Cross-Page QA, Accessibility, Live Integration & Production Build

**Goal:** Verify full-stack operation across `client/` + `server/`, accessibility compliance, visual parity with Penpot, and production readiness.

### Tasks
- [ ] **Task 6.1: Full-Stack Integration Smoke Test**
  - Boot MongoDB + `server/` (`npm --prefix server run dev`) + `client/` (`npm --prefix client run dev` via `/api` proxy) and verify end-to-end flows: Hero Waitlist submission, Partner Pilot submission, live public queue count update, Footer lock -> `/admin/login` -> `/admin/waitlist`, filtering, inviting, copying emails, exporting formula-safe CSV, and signing out.
- [ ] **Task 6.2: Accessibility & Responsive Audit**
  - Verify semantic `<header>`, `<main>`, `<nav>`, `<footer>`, single `<h1>`, keyboard Tab order, visible focus rings (`#C7FF00`), accessible names (`aria-label`) on lock button / eye toggle / checkboxes, `prefers-reduced-motion` support on Hero/Section 03 animations, and zero horizontal overflow at `390px`, `768px`, and `1440px`.
- [ ] **Task 6.3: Final Client Verification Gate**
  - Run `npm --prefix client run lint && npm --prefix client exec tsc -- --noEmit && npm --prefix client test && npm --prefix client run build` and ensure 0 warnings, 0 errors, and clean `client/dist/` bundle.
