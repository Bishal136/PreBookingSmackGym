# System Architecture — SMACKGYM Pre-Booking Waitlist (`RowHeader · 01 Pre-Booking Waitlist`)

> **Status:** Proposed Blueprint (with bootstrapped `client/` Vite+React+Tailwind scaffold and `server/` package manifest)  
> **Last Updated:** 2026-12-17  
> **Design Source:** Penpot Page `05 · Pre-Booking Waitlist` → `RowHeader · 01 Pre-Booking Waitlist` (`P04`, `P04M`, `P04A`, `P04B`)  
> **Primary Stack:** React 19, Vite 8, TypeScript, Tailwind CSS v4 (existing in `client/`) + Node.js, TypeScript, Express, MongoDB/Mongoose, Zod (proposed in `server/`)

---

## 1. Bird's-Eye Overview

The **SMACKGYM Pre-Booking Waitlist** application is the pre-launch web platform for **SMACKGYM Ltd** (London, UK). It serves two primary audiences from a unified full-stack codebase:

1. **Public Prospective Users (Athletes, Solo Coaches, Gyms/Clubs, and UK Universities):** Explores the upcoming Android Athlete App and Web Coach/Athlete Studio through interactive device previews (`P04` desktop `1440px` / `P04M` mobile `390px`) and reserves early access via either the **Hero Waitlist Form** (`Android App`, `Web Platform`, or `Both · Android + Web`) or the **Coach & University Pilot Form** (`Solo Coach`, `Gym / Club`, or `UK University` + roster size).
2. **SMACKGYM Operations Staff:** Authenticates through a split-screen pre-launch admin gate (`P04A`) using staff credentials or Google Workspace SSO to manage the `Subscribers` console (`P04B`), monitor real-time sign-up KPIs, filter/search intake queues, copy emails, export sanitized CSVs, and dispatch or resend early-access invitations.

Architecturally, the system is designed as a **Modular Monolith (SPA + REST API)** with a clean separation between a static-capable React/Vite frontend (`client/`) and an Express + MongoDB backend (`server/`).

### High-Level Topology

```mermaid
flowchart LR
    PublicUser["Public Visitor (Desktop 1440 / Mobile 390)"] --> Proxy["Reverse Proxy / CDN (Nginx or Edge)"]
    StaffAdmin["SMACKGYM Staff Admin"] --> Proxy

    Proxy -->|"Static SPA Bundle (/ , /admin/login , /admin/waitlist)"| Client["React 19 + Vite SPA (client/)"]
    Proxy -->|"/api/v1/* (HTTPS JSON)"| API["Express REST API (server/)"]

    Client -->|"REST Fetch + Credentials"| API
    StaffAdmin -.->|"Google Workspace OAuth2"| GoogleOAuth["Google Identity / Workspace"]
    GoogleOAuth -.->|"OAuth Callback + Verified Staff Email"| API

    API --> Validation["Zod Request Validation & Rate Limiter"]
    Validation --> Services["Domain Services (Waitlist, Auth, Admin, Invite)"]
    Services --> Mongo[("MongoDB (Subscribers, AdminUsers, InviteLogs)")]
    Services --> Mailer["Transactional Email Provider (Invites & Confirmations)"]
```

---

## 2. Repository Codemap

The repository currently contains a fresh Vite + React + TypeScript + Tailwind v4 starter in `client/` and an unpopulated `server/package.json`. Items marked **`[Existing]`** are present on disk today; items marked **`[Proposed]`** define the target TypeScript folder structure for `RowHeader · 01 Pre-Booking Waitlist`.

### Frontend Folder Structure (`client/`)

```text
client/
├── index.html                           # [Existing] Root HTML shell (Inter / Anton / Oswald fonts & SEO meta)
├── package.json                         # [Existing] React 19, Vite 8, Tailwind v4, TypeScript, oxlint
├── vite.config.ts                       # [Existing] Vite + React + Tailwind v4 config (+ /api dev proxy)
├── tsconfig.json                        # [Existing] Root TS project references
├── tsconfig.app.json                    # [Existing] Browser TypeScript compiler config
├── tsconfig.node.json                   # [Existing] Node/Vite TypeScript config
├── .oxlintrc.json                       # [Existing] Oxlint React/TypeScript rules
├── public/                              # [Existing] Static favicons & icons
│   ├── favicon.svg                      # [Existing]
│   └── icons.svg                        # [Existing]
└── src/
    ├── main.tsx                         # [Existing] ReactDOM root entry
    ├── App.tsx                          # [Existing] Root component delegating to app/AppRouter
    ├── index.css                        # [Existing] Tailwind v4 + Penpot @theme color & typography tokens
    ├── assets/                          # [Existing] Static media assets
    │   └── previews/                    # [Proposed] Hero gym bg, barbell editorial photo, Android & Web mockups
    ├── app/                             # [Proposed] Routing, providers & auth guards
    │   ├── AppRouter.tsx                # Routes: /, /admin/login, /admin/waitlist (lazy-loaded admin)
    │   ├── AdminAuthGuard.tsx           # Protects /admin/waitlist via /api/v1/auth/me
    │   └── WaitlistFlowContext.tsx      # Syncs Section 03 CTA pre-selection -> Hero Waitlist Form
    ├── pages/                           # [Proposed] Route-level pages matching Penpot boards P04/P04M, P04A, P04B
    │   ├── WaitlistLandingPage.tsx      # Single-page public site (Sections 01–07)
    │   ├── AdminLoginPage.tsx           # P04A · Admin Login (Pre-Launch Gate)
    │   └── WaitlistAdminPage.tsx        # P04B · Waitlist Admin Dashboard (Subscribers)
    ├── sections/                        # [Proposed] 7 vertical landing sections matching Penpot P04 & P04M
    │   ├── HeroWaitlistStage.tsx        # Section 01 · Navbar, Headline, HeroWaitlistFormCard, Dual Device Hero
    │   ├── ReleaseArchitectureStrip.tsx # Section 02 · 4-pillar summary strip
    │   ├── AndroidAndWebShowcase.tsx    # Section 03 · Light (#F4F5F1) Android & Web interactive showcase
    │   ├── CompleteFeatureMatrix.tsx    # Section 04 · 6 Android + 6 Web features ("Live Beta")
    │   ├── ScreenChoreographyGallery.tsx # Section 05 · 4 asymmetric live screen preview cards
    │   ├── CoachAndUniversityPilot.tsx  # Section 06 · Partner pilot capture banner & intake form
    │   └── PreLaunchFooter.tsx          # Section 07 · Compliance copy & discreet Admin Lock button
    ├── components/                      # [Proposed] Reusable, composable UI components
    │   ├── ui/                          # Button, PillChip, InputField, StatusDot, ToastBanner
    │   ├── waitlist/                    # HeroWaitlistFormCard, PartnerPilotFormPanel, WaitlistProofRow
    │   ├── showcase/                    # AndroidSwipeStack, WebBrowserTabs, DeviceFrames, PreviewCard
    │   └── admin/                       # AdminTopBar, MetricStrip, FilterToolbar, SubscribersTable, PaginationBar
    ├── hooks/                           # [Proposed] Custom hooks (useWaitlistStats, useAdminSubscribers, useDebounce)
    ├── data/                            # [Proposed] Typed static copy & feature matrices (pillars, features, gallery)
    ├── services/api/                    # [Proposed] Typed fetch client & API modules
    │   ├── httpClient.ts                # Base fetch wrapper (credentials: 'include', typed error contract)
    │   ├── waitlistApi.ts               # stats, subscribe, submitPartnerPilot
    │   ├── authApi.ts                   # login, googleSsoUrl, forgotPassword, me, logout
    │   └── adminSubscribersApi.ts       # listSubscribers, copyEmails, exportCsvUrl, invite, resend
    ├── types/                           # [Proposed] Shared frontend DTOs, form states & Penpot domain enums
    │   ├── waitlist.ts
    │   └── admin.ts
    └── utils/                           # [Proposed] Email validation, clipboard copy helper, date formatting
```

### Backend Folder Structure (`server/`)

```text
server/
├── package.json                         # [Existing] To be updated with TS, Express, Mongoose, Zod & scripts
├── tsconfig.json                        # [Proposed] Strict TypeScript config (src/ -> dist/, strict: true)
├── .env.example                         # [Proposed] Documented environment variable template (no real secrets)
└── src/
    ├── server.ts                        # [Proposed] Entry point: env validation, DB connect, listen, SIGTERM/SIGINT
    ├── app.ts                           # [Proposed] Express bootstrap: helmet, cors, cookies, rate limits, routes
    ├── config/                          # [Proposed] Environment, database & OAuth configuration
    │   ├── env.ts                       # Zod-validated process.env schema
    │   ├── database.ts                  # Mongoose connection pool & lifecycle hooks
    │   └── googleOAuth.ts               # Google Workspace OAuth2 client & staff domain allowlist
    ├── middleware/                      # [Proposed] Express middleware pipeline
    │   ├── requireAdminAuth.ts          # Verifies HttpOnly JWT cookie & active AdminUser
    │   ├── requireRole.ts               # RBAC guard (super_admin | ops_admin)
    │   ├── validateRequest.ts           # Generic Zod validator for req.body / req.query / req.params
    │   ├── rateLimiters.ts              # Public intake limiters vs. strict auth/reset limiters
    │   ├── requestLogger.ts             # Structured JSON logger with PII/cookie redaction
    │   └── errorHandler.ts              # Centralized AppError -> uniform JSON error responder
    ├── validators/                      # [Proposed] Zod request/query schemas & inferred TS DTO types
    │   ├── waitlist.schema.ts           # Hero waitlist & partner pilot intake validation
    │   ├── auth.schema.ts               # Admin login, forgot-password & OAuth callback validation
    │   └── adminSubscribers.schema.ts   # Query filters, pagination, bulk copy/export & invite params
    ├── routes/                          # [Proposed] Express routers mounted under /api/v1
    │   ├── index.ts                     # Mounts /health, /waitlist, /auth, /admin/subscribers
    │   ├── waitlist.routes.ts           # GET /stats, POST /subscribe, POST /partner-pilot
    │   ├── auth.routes.ts               # POST /login, /logout, /forgot-password, GET /me, /google, /google/callback
    │   └── adminSubscribers.routes.ts   # GET /, /emails, /export, POST /:id/invite, /:id/resend
    ├── controllers/                     # [Proposed] Thin HTTP handlers wrapped in catchAsync
    │   ├── waitlist.controller.ts
    │   ├── auth.controller.ts
    │   └── adminSubscribers.controller.ts
    ├── services/                        # [Proposed] Core business logic & DB orchestration
    │   ├── waitlist.service.ts          # Deduplicated upsert, partner pilot upgrade, 60s stats cache
    │   ├── auth.service.ts              # Bcrypt verification, JWT cookie issuance, Google SSO allowlist check
    │   ├── adminSubscribers.service.ts  # $facet KPIs + tab counts + pagination, CSV formula sanitization
    │   └── invite.service.ts            # Atomic waiting->invited transition, cooldown check, InviteLog write
    ├── models/                          # [Proposed] Typed Mongoose schemas & ESR indexes
    │   ├── Subscriber.model.ts          # Unified waitlist + partner pilot model
    │   ├── AdminUser.model.ts           # SMACKGYM staff accounts
    │   └── InviteLog.model.ts           # Immutable invite/resend audit log
    ├── integrations/                    # [Proposed] External provider adapters
    │   └── email.adapter.ts             # Transactional email client (invites, resends, password resets)
    ├── types/                           # [Proposed] Backend TS interfaces & Express Request augmentation
    │   └── express.d.ts
    └── utils/                           # [Proposed] Pure helper utilities
        ├── AppError.ts                  # Typed operational error class
        ├── catchAsync.ts                # Async Express wrapper
        ├── csvSafe.ts                   # RFC-4180 + formula-injection neutralization
        └── jwt.ts                       # Access/refresh token sign & verify helpers
```

### Module Dependency Boundaries

| Path | State | Responsibility | Depends On | Must NOT Depend On |
| :--- | :--- | :--- | :--- | :--- |
| `client/package.json`, `client/vite.config.ts` | **Existing** | Frontend build config (React `19.3.1`, Vite `8.4.3`, Tailwind `4.3.5`, TypeScript `~7.0.2`, `oxlint`) | Vite plugins | `server/` |
| `client/src/index.css` | **Existing** | Tailwind CSS v4 entry (`@import "tailwindcss";`) & Penpot `@theme` design tokens | Penpot library tokens | Component business logic |
| `client/src/app/` | **Proposed** | Router configuration (`/`, `/admin/login`, `/admin/waitlist`), AuthGuard, providers | `pages/`, `services/api/` | Backend models or secrets |
| `client/src/pages/` | **Proposed** | Route-level views (`WaitlistLandingPage`, `AdminLoginPage`, `WaitlistAdminPage`) | `sections/`, `components/`, `hooks/` | Direct `fetch` calls bypassing `services/api/` |
| `client/src/sections/` | **Proposed** | The 7 single-page landing sections (`HeroWaitlistStage` through `PreLaunchFooter`) | `components/`, `data/`, `hooks/`, `app/` | Admin-only state or direct HTTP clients |
| `client/src/components/` | **Proposed** | Reusable UI primitives (`ui/`, `waitlist/`, `showcase/`, `admin/`) | `types/`, `utils/`, CSS tokens | Page routing or direct `fetch` calls |
| `client/src/hooks/`, `client/src/data/` | **Proposed** | View-model hooks and static typed copy/feature data | `services/api/`, `types/` | JSX components or routing |
| `client/src/services/api/` | **Proposed** | Typed HTTP client, cookie credentials handling, endpoint wrappers | `types/`, `window.fetch` | React UI components |
| `client/src/types/`, `client/src/utils/` | **Proposed** | Pure frontend DTO types and stateless helpers | Standard browser APIs | `pages/`, `sections/`, `services/` |
| `client/src/assets/previews/` | **Proposed** | Optimized WebP/AVIF product screenshots & hero gym photography extracted from Penpot | Static Vite bundling | External unpinned URLs |
| `server/package.json` | **Existing** | Server package manifest (currently `"type": "commonjs"`, `"main": "index.js"`; to be updated for TypeScript build/dev scripts) | Node.js + TypeScript runtime | `client/` |
| `server/tsconfig.json` | **Proposed** | Strict TypeScript compiler config targeting `dist/` from `src/` (`strict: true`, `noUncheckedIndexedAccess: true`) | `typescript` | `client/` |
| `server/src/app.ts`, `server/src/server.ts` | **Proposed** | Express app bootstrap, security middleware (`helmet`, `cors`, rate-limit), route mounting & graceful shutdown | `routes/`, `middleware/`, `config/` | Business logic or direct DB writes |
| `server/src/config/` | **Proposed** | Validated environment config, Mongoose pooling, Google OAuth2 client | `zod`, `mongoose` | `controllers/`, `routes/` |
| `server/src/routes/` | **Proposed** | Typed HTTP route definitions (`/api/v1/waitlist`, `/api/v1/auth`, `/api/v1/admin/subscribers`) | `controllers/`, `middleware/`, `validators/` | Mongoose models directly |
| `server/src/validators/` | **Proposed** | Zod schemas & inferred DTO types for waitlist signup, partner pilot, admin login, table queries, invite actions | `zod` | Express `req`/`res` objects |
| `server/src/controllers/` | **Proposed** | Typed request parsing (`Request`/`Response`/`NextFunction`), cookie/header extraction, HTTP status formatting | `services/`, `utils/` | Raw Mongoose queries |
| `server/src/services/` | **Proposed** | Domain orchestration (deduplication, KPI aggregation, CSV neutralization, invite dispatch) | `models/`, `integrations/`, `utils/` | Express `req`/`res` objects |
| `server/src/models/` | **Proposed** | Typed Mongoose schemas, interfaces, enums, and ESR compound indexes (`Subscriber`, `AdminUser`, `InviteLog`) | `mongoose` | Controllers, routes, or HTTP errors |
| `server/src/middleware/` | **Proposed** | JWT/cookie auth verification, RBAC staff guard, Zod validator wrapper, rate limiters, error handler | `services/`, `models/`, `utils/` | Frontend state |
| `server/src/integrations/`, `server/src/utils/` | **Proposed** | Transactional email adapter and pure TypeScript utilities (`AppError`, `catchAsync`, `csvSafe`, `jwt`) | `config/`, third-party SDKs | Express routing or UI logic |

> **Toolchain Decision:** Both `client/` and `server/` use **TypeScript** end-to-end. The existing starter `server/package.json` (`"main": "index.js"`, `"type": "commonjs"`) will be updated with `typescript`, `tsx` (dev runner), `@types/express`, `@types/node`, and `tsc` compilation outputting `server/dist/server.js`.

---

## 3. Core Components & Boundaries

### Frontend Architecture

#### Routing & Access Boundaries
- **`/` (`WaitlistLandingPage` — Penpot `P04` Desktop `1440` & `P04M` Mobile `390`):** Public pre-launch single-page website. Uses smooth anchor navigation (`#android-app`, `#web-studio`, `#features`, `#live-screens`, `#waitlist-form`, `#partner-pilot`) instead of separate public routes, keeping all conversion surfaces in one scrollable experience.
- **`/admin/login` (`AdminLoginPage` — Penpot `P04A`):** Split-screen gate (`740px` editorial gym barbell panel left; `400px` centered sign-in column right). Includes `Back to waitlist` (`/`), `Work email`, `Password` with show/hide eye toggle, `Keep me signed in` toggle, `Forgot password?` flow, primary `Sign in` CTA, `Continue with Google Workspace` SSO button, and `Need admin access?` info trigger. Redirects immediately to `/admin/waitlist` if a valid staff session already exists.
- **`/admin/waitlist` (`WaitlistAdminPage` — Penpot `P04B`):** Protected operations console wrapped in an `AdminAuthGuard`. Unauthenticated visitors or expired sessions redirect to `/admin/login`. Clicking the header `SMACKGYM` wordmark returns to `/`; clicking `Sign out` revokes the session and navigates to `/admin/login`.

#### Landing Page Section Composition (`P04` & `P04M`)
1. **`Section 01 · HeroWaitlistStage` (`M01` on mobile):**
   - `SinglePageNavbar` (`1280 × 62` floating pill on desktop; `MobileNavbar` with `SMACKGYM` + `Reserve access` on mobile).
   - `HeroHeadlineStack` (`"Train smarter on Android. Coach & track on Web."` + `"Pre-book your founding access."`).
   - `HeroWaitlistFormCard`: `PlatformSelector` pills (`Android App` | `Web Platform` | `Both · Android + Web`, defaulting to `Both · Android + Web`), email field, `Join Waitlist` CTA, and `WaitlistProofRow` (`1,420+ athletes & UKSCA coaches queued · No spam · £0 Starter Week unlocked`).
   - `HeroWebFrame` (`app.smackgym.co.uk/home`) + `HeroAndroidFrame` + `KineticFloatBadge` (`Instant Cross-Platform Sync`).
2. **`Section 02 · ReleaseArchitectureStrip` (`M02`):** 4-pillar summary strip (`01 · ANDROID APP` Athlete Training Player, `02 · WEB PLATFORM` Athlete Analytics Hub, `03 · WEB STUDIO` Coach & Squad Studio, `04 · LIVE PREVIEW` Built for Fast Flow).
3. **`Section 03 · AndroidAndWebShowcase` (`M03`):** High-contrast light editorial band (`#F4F5F1`) split into two interactive showcases:
   - **`AndroidShowcaseRow`:** 4 mobile capability bullets + `"Pre-book Android early access"` CTA (pre-selects `Android App` and scrolls to the hero form) paired with `AndroidDeviceStage` (`Interactive Swipe Stack` cycling between `Something Hurts`, `Active Player`, and `Daily Fuel` screens with scroll-linked parallax).
   - **`WebShowcaseRow`:** `WebDesktopStage` with interactive view tabs (`Switch view: Coach Home · Course Builder · Athlete Hub`) paired with 4 web platform bullets and `"Pre-book Web early access"` CTA (pre-selects `Web Platform` and scrolls to the hero form).
4. **`Section 04 · CompleteFeatureMatrix` (`M04`):** Dual-column comparison (`Android App Features` with badge `Athlete APK · Batch #01` vs. `Web Platform Features` with badge `Athletes · Coaches · Admin`), 6 items per column all tagged `Live Beta`.
5. **`Section 05 · ScreenChoreographyGallery` (`M05`):** 4-card asymmetric product preview gallery (`Web Cinema Player`, `Android Recovery`, `Coach Plan Diffs`, `Android Player`).
6. **`Section 06 · CoachAndUniversityPilot` (`M06`):** Partner intake banner with 3 value perks (`85% net payouts`, `@*.ac.uk SAML SSO`, `1-on-1 studio setup`) and `PartnerPilotFormPanel`:
   - Step 1 (`Organisation type`): `Solo Coach` | `Gym / Club` | `UK University`
   - Step 2 (`Active athlete roster size`): `1–25 athletes` | `25–100` | `100+ campus`
   - Email field (`coach@university.ac.uk`) + `Request Partner Onboarding` CTA.
7. **`Section 07 · PreLaunchFooter` (`M07`):** Legal/compliance footer (`© 2026 SMACKGYM Ltd · London, United Kingdom · 18+ & UK GDPR Compliant`), quick section links on mobile (`M07`), and discreet lock icon button (`Footer · Admin Login Button`) linking to `/admin/login`.

#### Admin Dashboard Composition (`P04B`)
- **`AdminTopBar`:** `BrandBreadcrumb` (`SMACKGYM | Waitlist`) and `AdminAccountActions` (staff initials avatar, work email, `Sign out`).
- **`PageHeaderRow`:** `Subscribers` heading with global actions `Copy emails` and `Export CSV`.
- **`MetricStrip`:** 4 live KPI tiles (`Total sign-ups` + today's delta, `Waitlist`, `Partner pilots`, `Invites sent`).
- **`FilterToolbar`:** Category/status filter pills (`All`, `Waitlist`, `Partners`, `Invited` with live counts), debounced `Search email...` input, and `All platforms` dropdown filter (`All platforms`, `Android`, `Web`, `Android + Web`, `1–25 seats`, `25–100 seats`, `100+ seats`).
- **`SubscribersTable` & `TableFooterRow`:** Select-all / per-row checkboxes, columns (`EMAIL`, `TYPE`, `ACCESS`, `JOINED`, `STATUS`, `ACTION`), row-level `Invite` / `Resend` buttons, and server-backed pagination (`Showing X–Y of N`, `Previous`, page buttons, `Next`).

#### Design System Tokens (Extracted from Penpot Local Library)
- **Typography (`Inter`, `Anton`, `Oswald`):**
  - Display styles in library: `Hero` (`Anton 34/400`), `Title` (`Anton 26/400`), `KPI` (`Anton 24/400`), `Oswald` (`Oswald 11/600`), while `P04`/`P04A`/`P04B` layouts primarily render `Inter` across `46px/700` (hero), `38–42px/700` (section headings), `26–28px/700` (admin titles), `16px/400` (hero copy), `13–14.5px` (body/controls), and `10.5–11.5px` (kickers/meta).
- **Color Palette (Library + Screen Surfaces):**
  - Dark Canvas / Console Surfaces: `Canvas` `#101212`, `P04` deep sections `#090B0B` / `#0C0F0F` / `#070909`, `P04A`/`P04B` `#0E1010`, `Surface` `#1A1D1D` (cards `#121515` / `#141717`), `Surface Raised` `#222626`, `Line` `#2E3434` (`#222727` table hairlines).
  - Light Contrast Band (`Section 03`): Light Canvas `#F4F5F1`, Android Stage `#E8EBE4`, Light Divider `#DFE2DB`, Dark Ink `#0A0C0C`, Secondary Ink `#545C5C`.
  - Brand & Semantic Accents: `Electric Lime` `#C7FF00`, `Lime Press` `#B0E000`, `On Lime` `#101212` / `#090B0B`, `Primary` `#FFFFFF` / `#F5F7F7`, `Muted` `#A1A8A8`, `Subtle` `#7D8585`, `Success` `#22C55E` / Emerald Live `#34D399`, `Warning` `#F5A524`, `Info` `#5EB4FF`, `Safety Red` `#FF4B4B`, `Clinical Red` `#D92D20`, `Danger Surface` `#2A1314`.

#### State Management & API Client Boundary
- **Local UI State:** Showcase tabs (`WebDesktopStage`), interactive swipe stack (`AndroidDeviceStage`), waitlist platform pill selection, partner pilot selection chips, and table row checkbox selection live strictly inside React component/feature state.
- **Server State:** Public proof count (`GET /api/v1/waitlist/stats`), admin subscriber queries (`GET /api/v1/admin/subscribers`), and KPIs are synchronized from backend responses through `client/src/services/api/`.
- **Cross-Section Coupling:** Clicking `"Pre-book Android early access"` or `"Pre-book Web early access"` in `Section 03` updates a shared selected-platform context/callback and smooth-scrolls to `#waitlist-form`, focusing the email input without page reloads.

---

### Backend Architecture

#### Request Lifecycle
`Request -> Trust Proxy / Helmet / CORS -> Rate Limiter -> Request ID Logger -> Zod Validation Middleware -> Auth & Staff RBAC Middleware (admin routes) -> Controller -> Domain Service -> Mongoose Model -> Centralized Error Handler`

#### Proposed REST API Surface (`/api/v1`)

| Endpoint | Auth | Purpose |
| :--- | :--- | :--- |
| `GET /api/v1/health` | Public | Liveness & MongoDB readiness check |
| `GET /api/v1/waitlist/stats` | Public | Cached public queue counter (`queuedCount`, `badgeLabel`) for `WaitlistProofRow` |
| `POST /api/v1/waitlist/subscribe` | Public (Rate-limited) | Create or idempotently update individual waitlist entry (`email`, `platform`: `android` \| `web` \| `both`) |
| `POST /api/v1/waitlist/partner-pilot` | Public (Rate-limited) | Create partner pilot request (`email`, `organisationType`: `solo_coach` \| `gym_club` \| `uk_university`, `rosterSize`: `1_25` \| `25_100` \| `100_plus`) |
| `POST /api/v1/auth/login` | Public (Strict rate-limit) | Staff `Work email` + `Password` login; supports `keepMeSignedIn` cookie TTL |
| `GET /api/v1/auth/google` & `/callback` | Public -> Staff Allowlist | Google Workspace OAuth2 flow; restricts access to verified `@smackgym.co.uk` / allowlisted staff |
| `POST /api/v1/auth/forgot-password` | Public (Rate-limited) | Issues time-limited password reset link for staff accounts (generic 200 response to prevent enumeration) |
| `POST /api/v1/auth/logout` & `GET /api/v1/auth/me` | Staff Session | Clears HTTP-only session cookies or returns current staff profile (`initials`, `email`, `role`) |
| `GET /api/v1/admin/subscribers` | Staff Session | Paginated subscriber list + KPI strip + filter counts (`tab`, `search`, `platform`, `page`, `limit`) |
| `GET /api/v1/admin/subscribers/emails` | Staff Session | Returns filtered or selected email list for `Copy emails` action |
| `GET /api/v1/admin/subscribers/export` | Staff Session | Streams RFC-4180 formula-safe CSV of filtered or selected subscribers for `Export CSV` |
| `POST /api/v1/admin/subscribers/:id/invite` | Staff Session | Marks status `invited`, records `invitedAt` + `invitedBy`, and dispatches invite email |
| `POST /api/v1/admin/subscribers/:id/resend` | Staff Session | Re-dispatches invite email for `invited` rows (enforces per-subscriber cooldown) |

#### External Integrations
- **Google Workspace OAuth2:** Authenticates `Continue with Google Workspace` on `P04A`; rejects any Google account whose verified email is not active in `AdminUser` (or approved staff domain allowlist).
- **Transactional Email Service (e.g., Resend / Postmark / SES):** Dispatches optional waitlist confirmation notices, password-reset emails for `Forgot password?`, and `Batch #01` invite / resend emails triggered from `P04B`.

---

## 4. Critical Data & Request Flows

### Flow A: Public Waitlist & Partner Pilot Capture (`P04` / `P04M`)

```mermaid
sequenceDiagram
    participant V as Public Visitor
    participant UI as Hero / Pilot Form
    participant API as Express API
    participant VLD as Zod + Rate Limiter
    participant SVC as WaitlistService
    participant DB as MongoDB

    V->>UI: Select Platform or Org/Roster + Enter Email
    UI->>API: POST /api/v1/waitlist/subscribe (or /partner-pilot)
    API->>VLD: Check IP rate limit & validate payload
    VLD-->>API: Normalized email (lowercase, trimmed)
    API->>SVC: upsertSubscriber(dto)
    SVC->>DB: findOne({ email })
    alt Existing email with same recordType
        SVC->>DB: Update accessPreference / rosterSize (preserve joinedAt & invited status)
        DB-->>SVC: Updated Subscriber (idempotent)
        SVC-->>API: 200 OK (alreadyQueued: true)
    else New subscriber or upgraded partner pilot
        SVC->>DB: Insert or upgrade Subscriber document
        DB-->>SVC: Created Subscriber
        SVC-->>API: 201 Created (alreadyQueued: false)
    end
    API-->>UI: Confirmation state + updated queue signal
```

### Flow B: Admin Authentication (`P04A`) & Subscriber Invite / Export (`P04B`)

```mermaid
sequenceDiagram
    participant S as SMACKGYM Staff
    participant Gate as Admin Login (/admin/login)
    participant Dash as Waitlist Dashboard (/admin/waitlist)
    participant API as Express API
    participant DB as MongoDB
    participant Mail as Email Provider

    S->>Gate: Submit Work Email + Password (or Google Workspace SSO)
    Gate->>API: POST /api/v1/auth/login (rememberMe: true|false)
    API->>DB: Verify active AdminUser + bcrypt password hash
    API-->>Gate: 200 OK + Set-Cookie (HttpOnly, Secure, SameSite=Lax)
    Gate->>Dash: Navigate to /admin/waitlist

    Dash->>API: GET /api/v1/admin/subscribers?tab=all&page=1&limit=7
    API->>DB: Aggregation ($facet: KPIs, tab counts, paginated rows)
    DB-->>API: Metrics + 7 Subscriber rows
    API-->>Dash: 200 OK (JSON)

    S->>Dash: Click "Invite" on row (e.g. daniel.harris@gmail.com)
    Dash->>API: POST /api/v1/admin/subscribers/:id/invite
    API->>DB: Atomic update status "waiting" -> "invited" + insert InviteLog
    API->>Mail: Dispatch Batch #01 invite email
    Mail-->>API: Provider Message ID
    API-->>Dash: 200 OK (updated row status: "invited")
```

---

## 5. Data Model & Storage Strategy

### Primary Store (MongoDB / Mongoose)

#### 1. `Subscriber` Collection (`subscribers`)
Unifies both public intake paths (`HeroWaitlistFormCard` and `PartnerPilotFormPanel`) into a single indexed collection so `P04B`'s unified `SubscribersTable`, KPI strip, filter pills, search, and CSV export remain atomic and consistent.

| Field | Type / Enum | Notes |
| :--- | :--- | :--- |
| `email` | `String` (unique, lowercase, trimmed) | Primary deduplication key |
| `recordType` | `'waitlist' \| 'partner_pilot'` | Drives top-level `Waitlist` vs `Partners` KPIs and tabs |
| `subscriberType` | `'waitlist' \| 'coach_pilot' \| 'club_pilot' \| 'university_pilot'` | Maps to `TYPE` column (`Waitlist`, `Coach pilot`, `Club pilot`, `University pilot`) |
| `accessTarget` | `'android' \| 'web' \| 'both' \| '1_25' \| '25_100' \| '100_plus'` | Maps to `ACCESS` column (`Android`, `Web`, `Android + Web`, `1–25 seats`, `25–100 seats`, `100+ seats`) |
| `status` | `'waiting' \| 'invited'` | Maps to `STATUS` column and `Invited` filter pill |
| `sourceSection` | `'hero_waitlist' \| 'partner_pilot'` | Origin tracking |
| `ukAcDomain` | `Boolean` | Computed flag for `*.ac.uk` university priority triage |
| `inviteCount` | `Number` (default `0`) | Incremented on `Invite` / `Resend` |
| `invitedAt` | `Date \| null` | Timestamp of initial invite |
| `lastInviteSentAt` | `Date \| null` | Enforces resend cooldown |
| `invitedBy` | `ObjectId \| null` (ref `AdminUser`) | Staff attribution |
| `createdAt`, `updatedAt` | `Date` (timestamps) | `createdAt` renders in `JOINED` column |

#### 2. `AdminUser` Collection (`admin_users`)
| Field | Type / Enum | Notes |
| :--- | :--- | :--- |
| `email` | `String` (unique, lowercase) | Staff work email (e.g., `bishal@smackgym.co.uk`) |
| `fullName`, `initials` | `String` | Displayed in `P04B` header avatar (`BH`) |
| `passwordHash` | `String \| null` (`select: false`) | `bcrypt` hash (cost >= 12) for email/password login |
| `googleSubjectId` | `String \| null` | Bound on first Google Workspace SSO login |
| `role` | `'super_admin' \| 'ops_admin'` | RBAC role check |
| `isActive` | `Boolean` | Allows instant staff revocation without deleting audit history |
| `lastLoginAt` | `Date \| null` | Session audit |

#### 3. `InviteLog` Collection (`invite_logs`)
Records immutable dispatch history (`subscriberId`, `adminUserId`, `action`: `'invite' | 'resend'`, `providerMessageId`, `status`, `createdAt`) for operational traceability.

### Critical Indexes (ESR Rule)
- `subscribers`:
  - `{ email: 1 }` (`unique: true`) — deduplication and exact-match lookup.
  - `{ recordType: 1, status: 1, createdAt: -1 }` — backs `All` / `Waitlist` / `Partners` / `Invited` filter pills sorted newest-first.
  - `{ accessTarget: 1, createdAt: -1 }` — backs `All platforms` dropdown filter.
  - `{ createdAt: -1 }` — backs default table pagination and `+N today` KPI count.
- `invite_logs`:
  - `{ subscriberId: 1, createdAt: -1 }` — backs resend cooldown checks and audit lookup.

### Caching & Media Strategy
- **Public Stats Caching:** `GET /api/v1/waitlist/stats` caches aggregated counts in-memory (60s TTL) so landing page traffic never triggers repeated `countDocuments` / aggregation scans on MongoDB.
- **Static Media Assets:** Hero photography, `gym_overhead_barbell` editorial image (`P04A`), and app preview screens (`Section 01`, `Section 03`, `Section 05`) are bundled as optimized WebP/AVIF assets under `client/src/assets/` with explicit aspect-ratio containers to avoid Cumulative Layout Shift (CLS).

---

## 6. Cross-Cutting Concerns

- **Authentication & Authorization:**
  - Staff sessions use signed JWTs (access + refresh tokens or signed session token) stored exclusively in `HttpOnly`, `Secure` (production), `SameSite=Lax` cookies—never in `localStorage`.
  - `Keep me signed in` toggled **ON** issues a persistent session/refresh cookie (e.g., 14 days); toggled **OFF** issues a browser session cookie (expires on browser close, short idle TTL).
  - Google Workspace SSO enforces both Google-verified email and active membership in `AdminUser` (`@smackgym.co.uk` or explicit staff allowlist).
- **Input Validation, Rate Limiting & Security:**
  - Every `POST`, `PATCH`, and query-parameterized `GET` validates via Zod schemas prior to controller execution (`email` length/RFC format, strict enum allowlists for `platform`, `organisationType`, `rosterSize`, bounded `limit <= 100`).
  - Public intake endpoints (`POST /api/v1/waitlist/*`) enforce IP rate limiting (and optional Turnstile/honeypot bot protection) while returning generic duplicate-safe messages so attackers cannot enumerate whether an email is already registered.
  - `POST /api/v1/auth/login` and `POST /api/v1/auth/forgot-password` apply strict brute-force rate limiting.
  - HTTP hardening via `helmet` (with strict CSP), explicit CORS `origin` allowlist + `credentials: true`, and `express-mongo-sanitize` / Mongoose strict query casting.
  - **CSV Formula Injection Defense:** `Export CSV` escapes any cell value starting with `=`, `+`, `-`, `@`, `\t`, or `\r` by prefixing a single quote (`'`) before RFC-4180 quoting.
- **UK GDPR & Pre-Launch Privacy:**
  - Collects minimum pre-launch PII (`email` + platform/organisation intent). Does **not** collect special-category health data (Article 9 readiness/soreness/cycle data belongs strictly to the post-launch authenticated product, not the waitlist).
  - Public proof counter returns only aggregate integer counts, never subscriber emails.
- **Error Handling & Observability:**
  - Centralized Express error middleware returning uniform JSON `{ success: false, code, message, details? }` without stack traces in production.
  - Structured JSON request/audit logs (redacting `email`, `password`, cookies, and tokens).

---

## 7. Architectural Invariants (Non-Negotiable Rules)

1. **Zero Direct DB Access in Controllers:** Express controllers never import or query Mongoose models directly; all persistence, aggregation, and transaction logic runs through `server/src/services/`.
2. **Strict Schema Validation Before Execution:** Every public and admin request (body and query params) must pass Zod validation before entering a controller or service.
3. **Staff-Only Admin Console Isolation:** Every `/api/v1/admin/*` route must pass both authentication and active-staff RBAC middleware; unauthenticated requests to `/admin/waitlist` must redirect to `/admin/login`.
4. **No Subscriber Enumeration on Public Intake:** Public waitlist and partner-pilot endpoints must never expose whether another user's email already exists, and public stats endpoints must never return PII.
5. **Safe CSV & Selection Semantics:** `Export CSV` must neutralize spreadsheet formula prefixes (`=`, `+`, `-`, `@`), and both `Copy emails` and `Export CSV` must respect checked rows when >= 1 row is selected, or the active filtered query when 0 rows are selected.
6. **Idempotent Invite & Resend Guard:** Clicking `Invite` must atomically transition `waiting -> invited` and prevent duplicate simultaneous email sends; `Resend` must enforce a per-subscriber cooldown window.
7. **Zero Secrets in Source Control:** JWT secrets, database URIs, OAuth client secrets, and email API keys load exclusively from validated environment variables.

---

## 8. Deployment & Runtime Environment

### Local Development
- **Frontend (`client/`):** `npm run dev` (Vite dev server with `/api` proxy to Express backend), `npm run build` (`tsc -b && vite build`), `npm run lint` (`oxlint`).
- **Backend (`server/`):** TypeScript Express API server (`npm run dev` via `tsx watch src/server.ts`, `npm run build` via `tsc`, `npm start` via `node dist/server.js`), connecting to local or Atlas MongoDB.

### Production Topology
- **Reverse Proxy (Nginx / Caddy):** Terminates TLS (`https://`), serves the static Vite build from `client/dist/` with SPA history fallback (`index.html` for `/`, `/admin/login`, `/admin/waitlist`), and reverse-proxies `/api/*` to the Node/Express process managed by PM2 or Docker Compose.

### Required Environment Variables

| Variable | Scope | Purpose |
| :--- | :--- | :--- |
| `NODE_ENV` | `server` | `development` or `production` (controls secure cookies & error verbosity) |
| `PORT` | `server` | HTTP listen port for Express API |
| `MONGODB_URI` | `server` | MongoDB connection string |
| `CLIENT_ORIGIN` | `server` | Allowed CORS origin(s) for SPA requests with cookies |
| `JWT_ACCESS_SECRET` | `server` | Signing secret for short-lived admin access tokens |
| `JWT_REFRESH_SECRET` | `server` | Signing secret for persistent `Keep me signed in` refresh tokens |
| `GOOGLE_CLIENT_ID` | `server` | Google Workspace OAuth2 client ID |
| `GOOGLE_CLIENT_SECRET` | `server` | Google Workspace OAuth2 client secret |
| `GOOGLE_CALLBACK_URL` | `server` | Registered OAuth2 redirect URI (`/api/v1/auth/google/callback`) |
| `ADMIN_ALLOWED_DOMAINS` | `server` | Allowed staff email domain(s) (e.g., `smackgym.co.uk`) |
| `RESEND_API_KEY` (or SMTP vars) | `server` | Transactional email provider credential for invites & password resets |
| `EMAIL_FROM` | `server` | Verified sender address for outbound waitlist/invite mail |
| `VITE_API_BASE_URL` | `client` | Optional API origin override if SPA and API are hosted on distinct subdomains |

---

## 9. Architectural Decision Records (ADRs)

| ID | Decision | Rationale | Trade-off Accepted |
| :--- | :--- | :--- | :--- |
| **ADR-001** | **Unified `Subscriber` collection for Waitlist + Partner Pilots** | `P04B` displays both groups in one `Subscribers` table, combined KPI strip, unified search, and CSV export. Single collection enables single `$facet` aggregation and atomic email deduplication. | Requires careful handling if an individual waitlist email later upgrades to a Partner Pilot request (`recordType` promotion rule). |
| **ADR-002** | **Single-Bundle React SPA (`/` + `/admin/*`) with lazy-loaded admin routes** | Keeps `client/` as one deployable matching the Penpot `RowHeader · 01` prototype links (`Footer Lock` -> `P04A` -> `P04B` -> `SMACKGYM logo` -> `P04`). Lazy-loading `/admin/*` avoids shipping admin table/CSV logic to public visitors. | Admin UI shares the same Vite build pipeline and origin as the public site; strict backend RBAC remains mandatory. |
| **ADR-003** | **HttpOnly Cookie Auth + Google Workspace SSO Allowlist for Staff Gate (`P04A`)** | Protects admin credentials against XSS compared to `localStorage` JWTs, supports `Keep me signed in` TTL control cleanly, and enables one-click staff SSO via Google Workspace. | Requires explicit CORS `credentials: true` and `SameSite` cookie configuration if API is deployed on a separate subdomain. |
| **ADR-004** | **Server-Backed Filtering, Pagination & CSV Export in `P04B`** | Design shows `1,428` subscribers across `204` pages (`7` rows/page). Client-side filtering/export of full datasets would leak unnecessary PII into browser memory and degrade at scale. | Table interactions (`search`, `tab`, `platform`, `page`) require fast indexed API calls and debounced inputs. |
| **ADR-005** | **Design-Token Parity via Tailwind CSS v4 `@theme` Mapping** | Existing `client/` uses `@tailwindcss/vite` `^4.3.5`. Mapping all 16 Penpot library colors and `Anton` / `Oswald` / `Inter` typography tokens directly in `client/src/index.css` preserves 1:1 visual fidelity across dark and `#F4F5F1` light showcase bands. | Custom tokens must be maintained in sync if Penpot library styles evolve. |
| **ADR-006** | **End-to-End TypeScript Across `client/` and `server/`** | Aligns backend Express/Mongoose/Zod code with the existing TypeScript `client/` setup, enables compile-time type safety on API DTOs and Zod-inferred schemas, and catches contract mismatches early. | Adds a `tsc` build step (`src/` -> `dist/`) and type dependencies to `server/package.json`. |
