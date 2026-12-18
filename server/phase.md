# SMACKGYM Pre-Booking Waitlist Server Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use `superpowers:subagent-driven-development` (recommended) or `superpowers:executing-plans` to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the complete TypeScript Express + MongoDB REST API in `server/` powering the SMACKGYM Pre-Booking Waitlist public intake (`P04` / `P04M`), staff pre-launch authentication gate (`P04A`), and subscribers operations console (`P04B`).

**Architecture:** Modular layered monolith (`routes -> validators -> controllers -> services -> models`) compiled with strict TypeScript (`src/` -> `dist/`). Public forms (`POST /api/v1/waitlist/subscribe` and `POST /api/v1/waitlist/partner-pilot`) write into a unified `Subscriber` collection backed by ESR compound indexes, while staff endpoints under `/api/v1/admin/subscribers` use `$facet` aggregation, HttpOnly cookie JWTs (email/password + Google Workspace OAuth2 allowlist), formula-safe CSV streaming, and atomic invite dispatch with immutable `InviteLog` records.

**Tech Stack:** Node.js `v26+`, TypeScript (strict), Express 5 (or 4.x), Mongoose, Zod, `jsonwebtoken`, `bcryptjs`, `helmet`, `cors`, `cookie-parser`, `express-rate-limit`, `google-auth-library`, `tsx`, Vitest + Supertest + `mongodb-memory-server`.

**Spec:** [Architecture.md](../Architecture.md) (Sections 2–9, Penpot source `RowHeader · 01 Pre-Booking Waitlist`).

---

## Global Constraints

- **End-to-End TypeScript:** Replace the starter `server/package.json` CommonJS entry (`"main": "index.js"`) with strict TypeScript (`strict: true`, `noUncheckedIndexedAccess: true`) compiling `server/src/` to `server/dist/`.
- **Strict Layer Boundaries:** Routes bind middleware and controllers only; controllers contain zero Mongoose queries; services contain zero `req`/`res` objects; models depend only on `mongoose`.
- **Zod Input Validation:** Every `POST` body, query string, and `:id` route param must pass Zod validation via `validateRequest` before controller execution.
- **Auth & RBAC Isolation:** All `/api/v1/admin/*` routes require both `requireAdminAuth` (HttpOnly cookie JWT + active `AdminUser`) and `requireRole('super_admin', 'ops_admin')`. Never store tokens in `localStorage`.
- **No Public PII Leaks:** `GET /api/v1/waitlist/stats` returns aggregate counts only (cached 60s in memory); public intake endpoints must never reveal whether another user's email already exists.
- **CSV & Invite Safety:** CSV exports must prefix `=`, `+`, `-`, `@`, `\t`, `\r` values with `'` before RFC-4180 quoting; `Invite` transitions `waiting -> invited` atomically; `Resend` enforces a cooldown window.
- **Zero Secrets in Source Control:** Load all secrets through Zod-validated `env` (`src/config/env.ts`); commit `.env.example` only.

## Review Focus

1. **Waitlist-to-Partner Upgrade Preservation:** An email already in `subscribers` as `waitlist` later submits `POST /api/v1/waitlist/partner-pilot` — must promote `recordType` to `'partner_pilot'` and update `subscriberType` / `accessTarget` while preserving original `createdAt`, `status: 'invited'`, and `inviteCount`.
2. **Concurrent Invite / Rapid Resend Guard:** Simultaneous `POST /:id/invite` clicks or burst `POST /:id/resend` requests — atomic `findOneAndUpdate` status filter prevents double initial invites, and resend cooldown (`INVITE_RESEND_COOLDOWN_MINUTES`) returns `429` without firing duplicate emails.
3. **CSV Formula Injection & Selection Scope:** Malicious email local-parts or fields beginning with `=`, `+`, `-`, `@`, `\t`, `\r` in `Export CSV`, plus empty `ids` (export/copy full active filter) vs. checked `ids` (export/copy only selected rows).
4. **Auth Gate Edge Cases (`P04A`):** `isActive: false` staff user with an otherwise valid JWT cookie, non-allowlisted Google Workspace account login, and `keepMeSignedIn: false` (browser session cookie) vs. `keepMeSignedIn: true` (14-day persistent cookie).
5. **Search Regex & Pagination Bounds:** Special regex characters in `?search=a+b.c@lboro.ac.uk` must be escaped before `$regex` matching (preventing syntax errors/ReDoS), and `?page=0` or `?limit=5000` must fail Zod validation (`limit` default `7` matching `P04B`, max `100`).

---

## Phase 1: TypeScript & Express Foundation

### Task 1: TypeScript Toolchain, Zod Env Config & Error Utilities

**Files:**
- Modify: `server/package.json`
- Create: `server/tsconfig.json`
- Create: `server/.env.example`
- Create: `server/vitest.config.ts`
- Create: `server/src/config/env.ts`
- Create: `server/src/utils/AppError.ts`
- Create: `server/src/utils/catchAsync.ts`
- Test: `server/tests/unit/envAndErrors.test.ts`

**Interfaces:**
- Consumes: `Architecture.md` Section 8 environment variable specification.
- Produces:
  - `EnvConfig`, `parseEnv(raw?: NodeJS.ProcessEnv): EnvConfig`, `env: EnvConfig` (`src/config/env.ts`)
  - `AppError` (`new AppError(message: string, statusCode: number, code: string, details?: unknown)`) (`src/utils/AppError.ts`)
  - `catchAsync(fn: (req: Request, res: Response, next: NextFunction) => Promise<unknown>): RequestHandler` (`src/utils/catchAsync.ts`)

- [x] **Step 1: Update `server/package.json`, add `server/tsconfig.json`, `server/vitest.config.ts`, and `server/.env.example`**

Update `server/package.json` (`"type": "module"`, `"main": "dist/server.js"`, scripts: `dev`: `tsx watch src/server.ts`, `build`: `tsc`, `start`: `node dist/server.js`, `typecheck`: `tsc --noEmit`, `test`: `vitest run`) and configure `server/tsconfig.json` with `"module": "NodeNext"`, `"moduleResolution": "NodeNext"`, `"strict": true`, `"noUncheckedIndexedAccess": true`, `"rootDir": "src"`, `"outDir": "dist"`. Install runtime dependencies (`express`, `mongoose`, `zod`, `helmet`, `cors`, `cookie-parser`, `express-rate-limit`, `jsonwebtoken`, `bcryptjs`, `google-auth-library`, `dotenv`) and dev dependencies (`typescript`, `tsx`, `@types/node`, `@types/express`, `@types/cors`, `@types/cookie-parser`, `@types/jsonwebtoken`, `@types/bcryptjs`, `vitest`, `supertest`, `@types/supertest`, `mongodb-memory-server`). Populate `.env.example` with all variable names from `Architecture.md` Section 8 plus `INVITE_RESEND_COOLDOWN_MINUTES=10`.

- [x] **Step 2: Write the failing unit tests in `server/tests/unit/envAndErrors.test.ts`**

```ts
import { describe, expect, it } from 'vitest';
import { parseEnv } from '../../src/config/env.js';
import { AppError } from '../../src/utils/AppError.js';
import { catchAsync } from '../../src/utils/catchAsync.js';

describe('parseEnv & core utils', () => {
  it('rejects missing JWT_ACCESS_SECRET or short secrets', () => {
    expect(() => parseEnv({ NODE_ENV: 'test', PORT: '5000' } as NodeJS.ProcessEnv)).toThrow();
  });

  it('parses comma-separated ADMIN_ALLOWED_DOMAINS into lowercase array', () => {
    const cfg = parseEnv({
      NODE_ENV: 'test',
      PORT: '5000',
      MONGODB_URI: 'mongodb://127.0.0.1:27017/smackgym_test',
      CLIENT_ORIGIN: 'http://localhost:5173',
      JWT_ACCESS_SECRET: 'a'.repeat(32),
      JWT_REFRESH_SECRET: 'b'.repeat(32),
      ADMIN_ALLOWED_DOMAINS: 'SmackGym.co.uk, ops.smackgym.co.uk ',
      EMAIL_FROM: 'waitlist@smackgym.co.uk',
    } as NodeJS.ProcessEnv);
    expect(cfg.allowedAdminDomains).toEqual(['smackgym.co.uk', 'ops.smackgym.co.uk']);
  });

  it('creates operational AppError and forwards async rejection in catchAsync', async () => {
    const err = new AppError('Invalid input', 400, 'VALIDATION_ERROR');
    expect(err.isOperational).toBe(true);
    let forwarded: unknown;
    const handler = catchAsync(async () => { throw err; });
    await handler({} as never, {} as never, (e) => { forwarded = e; });
    expect(forwarded).toBe(err);
  });
});
```

- [x] **Step 3: Run test to verify it fails**

Run: `npm --prefix server test -- tests/unit/envAndErrors.test.ts`  
Expected: FAIL with module not found (`env.ts`, `AppError.ts`, `catchAsync.ts`).

- [x] **Step 4: Implement `parseEnv` in `src/config/env.ts`, `AppError` in `src/utils/AppError.ts`, and `catchAsync` in `src/utils/catchAsync.ts`**

Validate required env variables via Zod (32+ char JWT secrets, coerced `PORT`, `INVITE_RESEND_COOLDOWN_MINUTES` default `10`, optional Google/Resend keys in dev/test, `allowedAdminDomains` split/lowercased). Export `env` only when `NODE_ENV !== 'test'` or lazily via `getEnv()` so unit tests calling `parseEnv()` directly never crash on import.

- [x] **Step 5: Run tests and typecheck to verify pass**

Run: `npm --prefix server test -- tests/unit/envAndErrors.test.ts && npm --prefix server run typecheck`  
Expected: PASS and 0 TypeScript errors.

- [x] **Step 6: Commit**

```bash
git add server/package.json server/package-lock.json server/tsconfig.json server/vitest.config.ts server/.env.example server/src/config/env.ts server/src/utils/AppError.ts server/src/utils/catchAsync.ts server/tests/unit/envAndErrors.test.ts
git commit -m "chore(server): initialize TypeScript config, Zod env parser, and core error utils"
```

---

### Task 2: Database Lifecycle, Express App Shell & Security Middleware

**Files:**
- Create: `server/src/config/database.ts`
- Create: `server/src/middleware/validateRequest.ts`
- Create: `server/src/middleware/rateLimiters.ts`
- Create: `server/src/middleware/requestLogger.ts`
- Create: `server/src/middleware/errorHandler.ts`
- Create: `server/src/routes/index.ts`
- Create: `server/src/app.ts`
- Create: `server/src/server.ts`
- Test: `server/tests/integration/healthAndMiddleware.test.ts`

**Interfaces:**
- Consumes: `EnvConfig`, `AppError` (Task 1).
- Produces:
  - `connectDatabase(uri: string): Promise<typeof mongoose>`, `disconnectDatabase(): Promise<void>` (`src/config/database.ts`)
  - `validateRequest(schemas: { body?: ZodType; query?: ZodType; params?: ZodType }): RequestHandler` (`src/middleware/validateRequest.ts`)
  - `publicIntakeLimiter`, `authStrictLimiter`, `resendLimiter` (`src/middleware/rateLimiters.ts`)
  - `errorHandler: ErrorRequestHandler` (`src/middleware/errorHandler.ts`)
  - `apiRouter: Router` (`src/routes/index.ts`)
  - `createApp(envConfig?: EnvConfig): Express` (`src/app.ts`)

- [x] **Step 1: Write the failing test in `server/tests/integration/healthAndMiddleware.test.ts`**

Assert:
1. `GET /api/v1/health` returns `200` with `{ success: true, status: 'ok', dbState: ... }` and sets `helmet` security headers.
2. Unmatched `/api/v1/unknown` returns `404` JSON `{ success: false, code: 'NOT_FOUND', message: ... }` (never HTML).
3. A test route guarded by `validateRequest({ body: z.object({ email: z.string().email() }) })` returns `422` `{ success: false, code: 'VALIDATION_ERROR', details: [...] }` on invalid payload without stack trace in production mode.

- [x] **Step 2: Run test to verify it fails**

Run: `npm --prefix server test -- tests/integration/healthAndMiddleware.test.ts`  
Expected: FAIL (`createApp` not defined).

- [x] **Step 3: Implement database config, middleware pipeline, `createApp()`, and `server.ts`**

- `database.ts`: Mongoose `connect` with `maxPoolSize: 20`, `serverSelectionTimeoutMS: 5000`, plus clean `disconnectDatabase()`.
- `validateRequest.ts`: Parses `req.body`, `req.query`, `req.params` with Zod `.safeParse()`, writing parsed values back onto `req` (via `res.locals.validated` or typed assignment) and forwarding `AppError(..., 422, 'VALIDATION_ERROR', issues)` on failure.
- `rateLimiters.ts`: `publicIntakeLimiter` (20 req/15m per IP), `authStrictLimiter` (10 req/15m per IP), `resendLimiter` (5 req/15m per admin/subscriber). Bypass or raise ceiling cleanly when `NODE_ENV === 'test'` unless explicitly testing limits.
- `requestLogger.ts`: Structured JSON log line redacting `authorization`, `cookie`, `password`, and `email` fields.
- `errorHandler.ts`: Maps `AppError`, Mongoose duplicate-key `11000` (`409`), Mongoose `CastError` (`400`), and unexpected errors (`500`) to `{ success: false, code, message, ...(isDev && { stack }) }`.
- `app.ts` & `server.ts`: Configure `trust proxy`, `helmet()`, `cors({ origin: env.clientOriginList, credentials: true })`, `express.json({ limit: '32kb' })`, `cookieParser()`, mount `/api/v1`, catch-all 404, `errorHandler`, and graceful `SIGINT`/`SIGTERM` shutdown.

- [x] **Step 4: Run tests and verify pass**

Run: `npm --prefix server test -- tests/integration/healthAndMiddleware.test.ts && npm --prefix server run typecheck`  
Expected: PASS and 0 TypeScript errors.

- [ ] **Step 5: Commit**

```bash
git add server/src/config/database.ts server/src/middleware/validateRequest.ts server/src/middleware/rateLimiters.ts server/src/middleware/requestLogger.ts server/src/middleware/errorHandler.ts server/src/routes/index.ts server/src/app.ts server/src/server.ts server/tests/integration/healthAndMiddleware.test.ts
git commit -m "feat(server): add Express app shell, security middleware, and health endpoint"
```

---

## Phase 2: Data Models & Public Waitlist / Partner Intake (`P04` / `P04M`)

### Task 3: `Subscriber` Mongoose Model with ESR Compound Indexes

**Files:**
- Create: `server/src/models/Subscriber.model.ts`
- Test: `server/tests/unit/subscriberModel.test.ts`

**Interfaces:**
- Consumes: `mongoose`.
- Produces:
  - `RecordType` (`'waitlist' | 'partner_pilot'`)
  - `SubscriberType` (`'waitlist' | 'coach_pilot' | 'club_pilot' | 'university_pilot'`)
  - `AccessTarget` (`'android' | 'web' | 'both' | '1_25' | '25_100' | '100_plus'`)
  - `SubscriberStatus` (`'waiting' | 'invited'`)
  - `ISubscriber`, `SubscriberModel` (`src/models/Subscriber.model.ts`)

- [x] **Step 1: Write the failing model test in `server/tests/unit/subscriberModel.test.ts`**

Using `mongodb-memory-server`, assert:
1. `email` normalizes (`trim().toLowerCase()`) and enforces uniqueness (`11000` on duplicate insert).
2. `ukAcDomain` automatically sets `true` for `@lboro.ac.uk` / `@kcl.ac.uk` and `false` for `@gmail.com`.
3. Invalid enum values for `recordType`, `subscriberType`, `accessTarget`, or `status` fail Mongoose validation.
4. `SubscriberModel.syncIndexes()` builds the 4 expected indexes (`email_1`, `recordType_1_status_1_createdAt_-1`, `accessTarget_1_createdAt_-1`, `createdAt_-1`).

- [x] **Step 2: Run test to verify it fails**

Run: `npm --prefix server test -- tests/unit/subscriberModel.test.ts`  
Expected: FAIL (`Subscriber.model.ts` not found).

- [x] **Step 3: Implement `SubscriberModel` and ESR indexes in `src/models/Subscriber.model.ts`**

Define schema fields matching `Architecture.md` Section 5 (`email`, `recordType`, `subscriberType`, `accessTarget`, `status` default `'waiting'`, `sourceSection`, `ukAcDomain`, `inviteCount` default `0`, `invitedAt`, `lastInviteSentAt`, `invitedBy` ref `'AdminUser'`, `timestamps: true`). Compute `ukAcDomain` in pre-validate hook (`email.endsWith('.ac.uk')`).

- [x] **Step 4: Run test to verify it passes**

Run: `npm --prefix server test -- tests/unit/subscriberModel.test.ts`  
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add server/src/models/Subscriber.model.ts server/tests/unit/subscriberModel.test.ts
git commit -m "feat(server): add unified Subscriber Mongoose schema and ESR indexes"
```

---

### Task 4: Public Waitlist & Partner Pilot Validators, Service & Routes

**Files:**
- Create: `server/src/validators/waitlist.schema.ts`
- Create: `server/src/services/waitlist.service.ts`
- Create: `server/src/controllers/waitlist.controller.ts`
- Create: `server/src/routes/waitlist.routes.ts`
- Modify: `server/src/routes/index.ts`
- Test: `server/tests/integration/waitlistPublic.test.ts`

**Interfaces:**
- Consumes: `SubscriberModel`, `validateRequest`, `publicIntakeLimiter`, `catchAsync` (Tasks 1–3).
- Produces:
  - `subscribeSchema`, `partnerPilotSchema`, `SubscribeDto`, `PartnerPilotDto` (`src/validators/waitlist.schema.ts`)
  - `WaitlistStats`, `UpsertSubscriberResult`, `getPublicWaitlistStats(): Promise<WaitlistStats>`, `invalidateStatsCache(): void`, `subscribeWaitlist(dto: SubscribeDto): Promise<UpsertSubscriberResult>`, `submitPartnerPilot(dto: PartnerPilotDto): Promise<UpsertSubscriberResult>` (`src/services/waitlist.service.ts`)
  - `waitlistRouter: Router` (`src/routes/waitlist.routes.ts`)

- [x] **Step 1: Write the failing integration tests in `server/tests/integration/waitlistPublic.test.ts`**

Assert:
1. `POST /api/v1/waitlist/subscribe` with `{ email: 'Daniel.Harris@gmail.com', platform: 'both' }` returns `201` with `{ success: true, message: ... }` and stores `subscriberType: 'waitlist'`, `accessTarget: 'both'`, `sourceSection: 'hero_waitlist'`.
2. Re-submitting the same email (`daniel.harris@gmail.com`) with `{ platform: 'android' }` returns `200` (idempotent update of `accessTarget` to `'android'`, keeping `createdAt` and existing `status` intact) without leaking PII or failing with `500`.
3. `POST /api/v1/waitlist/partner-pilot` with `{ email: 'h.patel@lboro.ac.uk', organisationType: 'uk_university', rosterSize: '100_plus' }` returns `201` and stores `recordType: 'partner_pilot'`, `subscriberType: 'university_pilot'`, `accessTarget: '100_plus'`, `ukAcDomain: true`.
4. **Review Focus #1 Test:** If `a.rahman@kcl.ac.uk` first joined as `waitlist` and was already marked `status: 'invited'`, submitting `/partner-pilot` promotes `recordType` -> `'partner_pilot'`, `subscriberType` -> `'coach_pilot' | 'club_pilot' | 'university_pilot'`, and `accessTarget` -> roster size while keeping `status: 'invited'` and original `createdAt`.
5. `GET /api/v1/waitlist/stats` returns `{ success: true, data: { queuedCount: 3 } }` with zero emails or PII in response body, and caches for 60 seconds (invalidated on writes or via `invalidateStatsCache()` in tests).

- [x] **Step 2: Run test to verify it fails**

Run: `npm --prefix server test -- tests/integration/waitlistPublic.test.ts`  
Expected: FAIL (404 routes not mounted).

- [x] **Step 3: Implement schemas, service (with 60s stats cache & promotion rule), controller & routes**

Map `organisationType` (`solo_coach -> coach_pilot`, `gym_club -> club_pilot`, `uk_university -> university_pilot`) inside `waitlist.service.ts`. Return identical client-safe confirmation shapes regardless of duplicate detection nuances (differentiating HTTP `201` vs `200` cleanly without leaking other users' details). Mount `waitlistRouter` at `/waitlist` in `src/routes/index.ts`.

- [x] **Step 4: Run tests to verify pass**

Run: `npm --prefix server test -- tests/integration/waitlistPublic.test.ts && npm --prefix server run typecheck`  
Expected: PASS and 0 TypeScript errors.

- [ ] **Step 5: Commit**

```bash
git add server/src/validators/waitlist.schema.ts server/src/services/waitlist.service.ts server/src/controllers/waitlist.controller.ts server/src/routes/waitlist.routes.ts server/src/routes/index.ts server/tests/integration/waitlistPublic.test.ts
git commit -m "feat(server): add public waitlist, partner pilot intake, and cached stats API"
```

---

## Phase 3: Admin Authentication & Google Workspace SSO (`P04A`)

### Task 5: `AdminUser` Model, JWT Helpers & Auth/RBAC Middleware

**Files:**
- Create: `server/src/models/AdminUser.model.ts`
- Create: `server/src/utils/jwt.ts`
- Create: `server/src/types/express.d.ts`
- Create: `server/src/middleware/requireAdminAuth.ts`
- Create: `server/src/middleware/requireRole.ts`
- Test: `server/tests/unit/authMiddleware.test.ts`

**Interfaces:**
- Consumes: `env`, `AppError` (Task 1).
- Produces:
  - `AdminRole` (`'super_admin' | 'ops_admin'`), `IAdminUser`, `AdminUserModel` (`src/models/AdminUser.model.ts`)
  - `AdminTokenPayload` (`{ sub: string; role: AdminRole; email: string }`)
  - `signAccessToken`, `signRefreshToken`, `verifyAccessToken`, `verifyRefreshToken` (`src/utils/jwt.ts`)
  - `requireAdminAuth: RequestHandler` (`src/middleware/requireAdminAuth.ts`)
  - `requireRole(...roles: AdminRole[]): RequestHandler` (`src/middleware/requireRole.ts`)

- [x] **Step 1: Write the failing unit tests in `server/tests/unit/authMiddleware.test.ts`**

Assert:
1. `AdminUserModel` hashes `passwordHash` with `bcryptjs` (cost >= 12) when modified and excludes `passwordHash` by default (`select: false`).
2. `requireAdminAuth` rejects missing cookie (`401 UNAUTHENTICATED`), tampered JWT (`401`), and **Review Focus #4:** valid JWT for an `AdminUser` whose `isActive` was flipped to `false` (`403 ACCOUNT_DISABLED`).
3. `requireRole('super_admin')` rejects `ops_admin` with `403 FORBIDDEN` and passes `super_admin`.

- [x] **Step 2: Run test to verify it fails**

Run: `npm --prefix server test -- tests/unit/authMiddleware.test.ts`  
Expected: FAIL.

- [x] **Step 3: Implement `AdminUserModel`, `jwt.ts`, Express `req.adminUser` augmentation, `requireAdminAuth`, and `requireRole`**

Set `req.adminUser` (`{ id, email, fullName, initials, role }`) inside `requireAdminAuth` after verifying the `smackgym_access` cookie (or refreshed token) against `AdminUserModel.findById(payload.sub).select('email fullName initials role isActive').lean()`.

- [x] **Step 4: Run test to verify it passes**

Run: `npm --prefix server test -- tests/unit/authMiddleware.test.ts && npm --prefix server run typecheck`  
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add server/src/models/AdminUser.model.ts server/src/utils/jwt.ts server/src/types/express.d.ts server/src/middleware/requireAdminAuth.ts server/src/middleware/requireRole.ts server/tests/unit/authMiddleware.test.ts
git commit -m "feat(server): add AdminUser model, JWT helpers, and staff RBAC middleware"
```

---

### Task 6: Staff Auth Endpoints, Forgot Password, Google Workspace OAuth2 & Admin Seeder

**Files:**
- Create: `server/src/integrations/email.adapter.ts`
- Create: `server/src/config/googleOAuth.ts`
- Create: `server/src/validators/auth.schema.ts`
- Create: `server/src/services/auth.service.ts`
- Create: `server/src/controllers/auth.controller.ts`
- Create: `server/src/routes/auth.routes.ts`
- Create: `server/src/scripts/seedAdmin.ts`
- Modify: `server/src/routes/index.ts`
- Test: `server/tests/integration/adminAuth.test.ts`

**Interfaces:**
- Consumes: `AdminUserModel`, `jwt`, `requireAdminAuth`, `authStrictLimiter`, `validateRequest` (Tasks 1–5).
- Produces:
  - `EmailAdapter`, `SendEmailInput`, `SendEmailResult`, `createEmailAdapter(envConfig?: EnvConfig): EmailAdapter` (`src/integrations/email.adapter.ts`)
  - `buildGoogleAuthUrl(state: string): string`, `verifyGoogleStaffCallback(code: string): Promise<{ email: string; emailVerified: boolean; sub: string; name?: string }>` (`src/config/googleOAuth.ts`)
  - `loginSchema`, `forgotPasswordSchema`, `LoginDto`, `ForgotPasswordDto` (`src/validators/auth.schema.ts`)
  - `loginWithPassword`, `loginWithGoogleProfile`, `requestPasswordReset`, `getAdminProfile` (`src/services/auth.service.ts`)
  - `authRouter: Router` (`src/routes/auth.routes.ts`)

- [x] **Step 1: Write the failing auth integration tests in `server/tests/integration/adminAuth.test.ts`**

Assert:
1. `POST /api/v1/auth/login` with valid `bishal@smackgym.co.uk` + password + `keepMeSignedIn: true` sets `HttpOnly` `SameSite=Lax` cookies with `Max-Age` (14 days on refresh cookie) and returns `{ id, email, fullName, initials: 'BH', role }`.
2. **Review Focus #4:** `keepMeSignedIn: false` sets session cookies without persistent `Max-Age`/`Expires`.
3. `GET /api/v1/auth/me` with valid cookie returns `200`; after `POST /api/v1/auth/logout`, `GET /api/v1/auth/me` returns `401`.
4. `POST /api/v1/auth/forgot-password` returns generic `200` for both known and unknown emails (preventing staff account enumeration) and invokes `emailAdapter` only for active known staff.
5. **Review Focus #4:** Google Workspace SSO service rejects unverified emails or domains outside `ADMIN_ALLOWED_DOMAINS` / inactive `AdminUser` with `403 SSO_NOT_AUTHORIZED`, and links `googleSubjectId` on valid staff login.

- [x] **Step 2: Run test to verify it fails**

Run: `npm --prefix server test -- tests/integration/adminAuth.test.ts`  
Expected: FAIL.

- [x] **Step 3: Implement `email.adapter.ts`, `googleOAuth.ts`, `auth.schema.ts`, `auth.service.ts`, `auth.controller.ts`, `auth.routes.ts`, and `seedAdmin.ts`**

Support `POST /login`, `POST /logout`, `POST /forgot-password`, `GET /me`, `GET /google`, `GET /google/callback` (verifying signed OAuth `state` cookie against CSRF, checking `emailVerified` + `allowedAdminDomains` + active `AdminUser`, and redirecting back to `${CLIENT_ORIGIN}/admin/waitlist` or `/admin/login?error=unauthorized`). Add `email.adapter.ts` using Resend REST fetch when `RESEND_API_KEY` is configured and safe structured no-op logging in local/test mode. Provide `src/scripts/seedAdmin.ts` CLI to create/update an initial staff account from `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` env vars.

- [x] **Step 4: Run tests to verify pass**

Run: `npm --prefix server test -- tests/integration/adminAuth.test.ts && npm --prefix server run typecheck`  
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add server/src/integrations/email.adapter.ts server/src/config/googleOAuth.ts server/src/validators/auth.schema.ts server/src/services/auth.service.ts server/src/controllers/auth.controller.ts server/src/routes/auth.routes.ts server/src/scripts/seedAdmin.ts server/src/routes/index.ts server/tests/integration/adminAuth.test.ts
git commit -m "feat(server): add staff auth, cookie session TTL, password reset, and Google Workspace SSO"
```

---

## Phase 4: Admin Subscribers Dashboard Query, Copy & Safe CSV Export (`P04B`)

### Task 7: Subscribers `$facet` Aggregation, KPIs, Safe Search & Pagination

**Files:**
- Create: `server/src/validators/adminSubscribers.schema.ts`
- Create: `server/src/services/adminSubscribers.service.ts`
- Test: `server/tests/integration/adminSubscribersQuery.test.ts`

**Interfaces:**
- Consumes: `SubscriberModel`, `AppError` (Tasks 1 & 3).
- Produces:
  - `listSubscribersQuerySchema`, `bulkSelectionQuerySchema`, `subscriberIdParamSchema`, `ListSubscribersQuery`, `BulkSelectionQuery` (`src/validators/adminSubscribers.schema.ts`)
  - `SubscribersDashboardResponse`, `listSubscribers(query: ListSubscribersQuery): Promise<SubscribersDashboardResponse>` (`src/services/adminSubscribers.service.ts`)

- [x] **Step 1: Write the failing query/aggregation tests in `server/tests/integration/adminSubscribersQuery.test.ts`**

Seed realistic records matching Penpot `P04B` (`daniel.harris@gmail.com` Waitlist/Android+Web, `h.patel@lboro.ac.uk` University pilot/100+, `tom.reid@reidcoaching.co.uk` Coach pilot/Invited, `sophie.turner92@outlook.com`, `a.rahman@kcl.ac.uk`, `claire.hughes@northsidegym.uk`, `jack.oconnor@icloud.com`, plus an 8th record). Assert:
1. Default `tab=all`, `page=1`, `limit=7` returns `metrics: { totalSignups: 8, todaySignups: ..., waitlistCount, partnerCount, invitedCount }`, `tabCounts: { all: 8, waitlist, partners, invited }`, `pagination: { page: 1, limit: 7, total: 8, totalPages: 2 }`, and `7` rows sorted newest-first (`createdAt: -1`).
2. `tab=partners` filters `recordType: 'partner_pilot'`; `tab=invited` filters `status: 'invited'`; `platform=100_plus` filters `accessTarget: '100_plus'`.
3. **Review Focus #5:** `search=h.patel+test@lboro` (regex metacharacters `+`, `.`) escapes cleanly without throwing `MongoServerError` and returns exact literal substring matches.
4. **Review Focus #5:** `listSubscribersQuerySchema` rejects `page: 0` and `limit: 200` (`422`).

- [x] **Step 2: Run test to verify it fails**

Run: `npm --prefix server test -- tests/integration/adminSubscribersQuery.test.ts`  
Expected: FAIL.

- [x] **Step 3: Implement `adminSubscribers.schema.ts` and `listSubscribers` in `adminSubscribers.service.ts`**

Escape regex metacharacters via `search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')`. Compute global KPI strip (`totalSignups`, `todaySignups` from UTC start-of-day, `waitlistCount`, `partnerCount`, `invitedCount`) in one `$facet` pass and filtered pagination (`tab`, `platform`, `search`, `page`, `limit`) cleanly so KPI cards stay global while `tabCounts` reflect the current `search`/`platform` scope or global counts consistently.

- [x] **Step 4: Run tests to verify pass**

Run: `npm --prefix server test -- tests/integration/adminSubscribersQuery.test.ts && npm --prefix server run typecheck`  
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add server/src/validators/adminSubscribers.schema.ts server/src/services/adminSubscribers.service.ts server/tests/integration/adminSubscribersQuery.test.ts
git commit -m "feat(server): add admin subscribers $facet aggregation, safe search, and pagination"
```

---

### Task 8: Bulk Copy Emails, Formula-Safe CSV Export & Subscribers Routes

**Files:**
- Create: `server/src/utils/csvSafe.ts`
- Modify: `server/src/services/adminSubscribers.service.ts`
- Create: `server/src/controllers/adminSubscribers.controller.ts`
- Create: `server/src/routes/adminSubscribers.routes.ts`
- Modify: `server/src/routes/index.ts`
- Test: `server/tests/integration/adminSubscribersExport.test.ts`

**Interfaces:**
- Consumes: `listSubscribers`, `bulkSelectionQuerySchema`, `requireAdminAuth`, `requireRole` (Tasks 5 & 7).
- Produces:
  - `escapeCsvCell(value: string | number | null | undefined): string`, `rowsToSafeCsv(headers: string[], rows: Array<Array<string | number | null | undefined>>): string` (`src/utils/csvSafe.ts`)
  - `getSubscriberEmails(query: BulkSelectionQuery): Promise<string[]>`, `buildSubscribersCsv(query: BulkSelectionQuery): Promise<string>` (`src/services/adminSubscribers.service.ts`)
  - `adminSubscribersRouter: Router` (`src/routes/adminSubscribers.routes.ts`)

- [x] **Step 1: Write the failing CSV & bulk selection tests in `server/tests/integration/adminSubscribersExport.test.ts`**

Assert:
1. Unauthenticated `GET /api/v1/admin/subscribers`, `/emails`, and `/export` return `401`.
2. **Review Focus #3:** `escapeCsvCell('=CMD("calc")')` -> `"'=CMD(\"\"calc\"\")"`; inputs starting with `+`, `-`, `@`, `\t`, `\r` are prefixed with `'` before RFC-4180 quoting.
3. **Review Focus #3:** `GET /api/v1/admin/subscribers/emails?ids=id1,id2` returns only those 2 selected emails; omitting `ids` returns all emails matching the active `tab` / `search` / `platform` filter.
4. `GET /api/v1/admin/subscribers/export` responds `200` with `Content-Type: text/csv; charset=utf-8`, `Content-Disposition: attachment; filename="smackgym-subscribers.csv"`, and header row `Email,Type,Access,Joined,Status,UK University`.

- [x] **Step 2: Run test to verify it fails**

Run: `npm --prefix server test -- tests/integration/adminSubscribersExport.test.ts`  
Expected: FAIL.

- [x] **Step 3: Implement `csvSafe.ts`, `getSubscriberEmails`, `buildSubscribersCsv`, controller, and router**

Protect the entire `adminSubscribersRouter` with `router.use(requireAdminAuth, requireRole('super_admin', 'ops_admin'))`. Mount at `/admin/subscribers` in `src/routes/index.ts`.

- [x] **Step 4: Run tests to verify pass**

Run: `npm --prefix server test -- tests/integration/adminSubscribersExport.test.ts && npm --prefix server run typecheck`  
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add server/src/utils/csvSafe.ts server/src/services/adminSubscribers.service.ts server/src/controllers/adminSubscribers.controller.ts server/src/routes/adminSubscribers.routes.ts server/src/routes/index.ts server/tests/integration/adminSubscribersExport.test.ts
git commit -m "feat(server): add admin copy-emails and formula-safe CSV export endpoints"
```

---

## Phase 5: Invite & Resend Workflow + Audit Trail (`P04B`)

### Task 9: `InviteLog` Model, Atomic Invite Dispatch & Resend Cooldown

**Files:**
- Create: `server/src/models/InviteLog.model.ts`
- Create: `server/src/services/invite.service.ts`
- Modify: `server/src/controllers/adminSubscribers.controller.ts`
- Modify: `server/src/routes/adminSubscribers.routes.ts`
- Test: `server/tests/integration/adminInviteFlow.test.ts`

**Interfaces:**
- Consumes: `SubscriberModel`, `EmailAdapter`, `subscriberIdParamSchema`, `resendLimiter`, `env` (Tasks 1–8).
- Produces:
  - `InviteAction` (`'invite' | 'resend'`), `IInviteLog`, `InviteLogModel` (`src/models/InviteLog.model.ts`)
  - `InviteDispatchResult`, `sendInitialInvite(subscriberId: string, adminUserId: string, emailAdapter?: EmailAdapter): Promise<InviteDispatchResult>`, `resendInvite(subscriberId: string, adminUserId: string, emailAdapter?: EmailAdapter): Promise<InviteDispatchResult>` (`src/services/invite.service.ts`)

- [x] **Step 1: Write the failing invite & resend tests in `server/tests/integration/adminInviteFlow.test.ts`**

Using a mock `EmailAdapter` (`vi.fn()`), assert:
1. `POST /api/v1/admin/subscribers/:id/invite` on a `waiting` subscriber flips `status` -> `'invited'`, sets `inviteCount: 1`, `invitedAt`, `lastInviteSentAt`, `invitedBy`, writes 1 `InviteLog` (`action: 'invite'`), and sends 1 email.
2. **Review Focus #2:** Firing two concurrent `POST /:id/invite` requests on the same `waiting` subscriber executes only **one** email dispatch (atomic `findOneAndUpdate({ _id, status: 'waiting' }, ...)` wins once; the losing request returns `409 ALREADY_INVITED`).
3. `POST /api/v1/admin/subscribers/:id/resend` on a `waiting` subscriber returns `409 NOT_YET_INVITED`.
4. **Review Focus #2:** `POST /:id/resend` succeeds once after cooldown expires (`inviteCount` increments, `InviteLog` `action: 'resend'` written), and an immediate second `POST /:id/resend` within `INVITE_RESEND_COOLDOWN_MINUTES` returns `429 RESEND_COOLDOWN` with zero duplicate email sends.

- [x] **Step 2: Run test to verify it fails**

Run: `npm --prefix server test -- tests/integration/adminInviteFlow.test.ts`  
Expected: FAIL.

- [x] **Step 3: Implement `InviteLogModel`, `invite.service.ts`, and wire `/:id/invite` + `/:id/resend` routes**

Check `subscriberIdParamSchema` (`mongoose.isValidObjectId` -> `400`/`422` on malformed ID). On email adapter failure during initial `invite`, roll back `status` or record `InviteLog` `status: 'failed'` and surface `502 EMAIL_DISPATCH_FAILED` so operators see failed dispatches instead of silent false-successes.

- [x] **Step 4: Run tests to verify pass**

Run: `npm --prefix server test -- tests/integration/adminInviteFlow.test.ts && npm --prefix server run typecheck`  
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add server/src/models/InviteLog.model.ts server/src/services/invite.service.ts server/src/controllers/adminSubscribers.controller.ts server/src/routes/adminSubscribers.routes.ts server/tests/integration/adminInviteFlow.test.ts
git commit -m "feat(server): add atomic invite dispatch, resend cooldown, and InviteLog audit trail"
```

---

## Phase 6: End-to-End Verification & Build Readiness

### Task 10: Full-Journey Integration Test, Typecheck & Production Build Gate

**Files:**
- Create: `server/tests/integration/fullWaitlistLifecycle.test.ts`
- Modify: `server/package.json` (ensure `lint` / `typecheck` / `build` / `test` scripts are complete)

**Interfaces:**
- Consumes: All modules from Tasks 1–9.
- Produces: Verified end-to-end test suite and production `server/dist/server.js` build artifact.

- [x] **Step 1: Write `server/tests/integration/fullWaitlistLifecycle.test.ts`**

Exercise the complete Penpot `RowHeader · 01` server journey in sequence using Supertest cookie agent + `mongodb-memory-server`:
1. Public athlete subscribes (`POST /api/v1/waitlist/subscribe` -> `201`).
2. University coach submits partner pilot (`POST /api/v1/waitlist/partner-pilot` -> `201`).
3. Public stats reflect `queuedCount === 2` (`GET /api/v1/waitlist/stats`).
4. Unauthenticated access to `/api/v1/admin/subscribers` fails (`401`).
5. Staff admin signs in (`POST /api/v1/auth/login` -> `200` + cookies).
6. Dashboard lists both rows & accurate KPIs (`GET /api/v1/admin/subscribers`).
7. Staff invites athlete (`POST /api/v1/admin/subscribers/:id/invite` -> `200`), filters `?tab=invited`, copies emails (`/emails`), and exports CSV (`/export`).
8. Staff signs out (`POST /api/v1/auth/logout`), verifying subsequent admin calls return `401`.

- [x] **Step 2: Run full test suite, typecheck, and TypeScript production build**

Run:
```bash
npm --prefix server run typecheck && npm --prefix server test && npm --prefix server run build
```
Expected: All unit & integration tests PASS with 0 failures, `tsc --noEmit` exits `0`, and `server/dist/server.js` compiles cleanly.

- [ ] **Step 3: Commit**

```bash
git add server/tests/integration/fullWaitlistLifecycle.test.ts server/package.json
git commit -m "test(server): add end-to-end waitlist lifecycle integration suite and verify build"
```
