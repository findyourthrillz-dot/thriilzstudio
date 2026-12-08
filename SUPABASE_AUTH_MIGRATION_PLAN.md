# THRiLLZ Creative Studio — Shared Supabase Auth Migration Plan

**Application:** `studio.thrillz.org`  
**Parent Ecosystem:** `thrillz.org`  
**Objective:** Replace the temporary custom PBKDF2-SHA512 + HMAC-SHA256 cookie authentication system with **Supabase Auth** connected to the existing THRiLLZ Supabase project, while preserving Studio's distinct RBAC roles, Delta State operations, and existing `thrillz.org` tables/policies.

---

## 1. Stage 1 Inspection Findings

### 1.1 Existing Authentication Dependencies Identified
1. **`server/auth.ts`**:
   - Custom `hashPassword` / `verifyPassword` (PBKDF2-SHA512, 100k iterations).
   - Custom `signSessionToken` / `verifySessionToken` (HMAC-SHA256 using `SESSION_SECRET`).
   - Cookie helpers (`SESSION_COOKIE_NAME = 'thrillz_studio_session'`, `parseCookies`, `setSessionCookie`, `clearSessionCookie`).
   - Express guards (`requireAuth`, `requirePermission`, `requireAnyRole`) reading `req.currentUser`.
2. **`server/routes.ts`**:
   - Global middleware (lines 87–98) authenticating requests via signed `thrillz_studio_session` cookie.
   - `GET /api/auth/me`, `POST /api/auth/login`, `POST /api/auth/register`, `POST /api/auth/logout` (lines 497–679).
   - `PATCH /api/dashboard/profile` allowing mutable `thrillzUserId` (must be protected once bound to `auth.uid()`).
   - `PATCH /api/admin/users/:id/roles` lacking strict `UserRole` validation against `'public_visitor'` / invalid strings.
3. **`server/store.ts` & `data/studio-db.json`**:
   - `StoredUser` stores `passwordHash: string`.
   - Inspected `data/studio-db.json`: contains **only the 7 seeded baseline demo accounts** (`admin@studio.thrillz.org`, `pm@studio.thrillz.org`, `client@verveafrica.example`, `zainab.talent@example.com`, `emeka.talent@example.com`, `crew@studio.thrillz.org`, `vendor@cinerentng.example`) and **zero real user registrations**.
4. **`server/supabaseStatus.ts` & `server/services/ecosystemBridge.ts`**:
   - Reads `SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `THRILLZ_SHARED_AUTH_ENABLED`.
   - Does not yet read `SUPABASE_ANON_KEY` or instantiate a server-side Supabase Auth token verifier client (`auth.getUser(token)`).
5. **`src/context/AuthContext.tsx`, `src/services/api.ts`, `src/pages/auth/AuthPages.tsx`, `src/App.tsx`**:
   - Client relies on cookie-backed `/api/auth/login`, `/api/auth/register`, `/api/auth/logout`, `/api/auth/me`.
   - Missing `@supabase/supabase-js` browser client, `onAuthStateChange` listener, `Authorization: Bearer <token>` injection, email verification states, password reset/recovery routes (`/auth/forgot-password`, `/auth/reset-password`, `/auth/callback`), and Studio onboarding completion for authenticated `thrillz.org` users without a Studio profile yet.
   - `AuthPages.tsx` contains hardcoded `ThrillzStudio2026!` demo quick-fill buttons tied to custom PBKDF2 hashes.
6. **`.env.example` & `README.md`**:
   - `.env.example` defines `SESSION_SECRET`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, but is missing `SUPABASE_ANON_KEY` and `VITE_SUPABASE_AUTH_REDIRECT_URL`.
7. **Database Migrations (`supabase/migrations/0001–0003`)**:
   - `studio_profiles.id` lacks a live `auth.users(id)` reference or `auth_user_id` column.
   - `0002_rls_policies.sql` enabled RLS on 22 tables, omitted RLS on 25+ remaining `studio_*` tables, left policies missing on several RLS-enabled tables (`studio_clients`, `studio_creative_briefs`, `studio_deliverables`, `studio_talent_contracts`, `studio_opportunities`, `studio_opportunity_applications`, `studio_talent_bookings`, `studio_quotations`, `studio_payments`, `studio_documents`), and allowed `WITH CHECK (TRUE)` inserts on `studio_enquiries` / `studio_business_interest_requests` without locking `submitted_by_user_id`.

---

## 2. Target Architecture & Implementation Plan

### Step A — Environment & Supabase Client Setup
- Update `.env.example` and `README.md` with:
  - Browser-safe: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`
  - Server-side: `SUPABASE_URL`, `SUPABASE_ANON_KEY` (and optional strictly server-only `SUPABASE_SERVICE_ROLE_KEY`)
  - Remove legacy `SESSION_SECRET` auth dependency.
- Create `src/lib/supabase.ts` using `@supabase/supabase-js` (`persistSession: true`, `autoRefreshToken: true`, `detectSessionInUrl: true`) with clean unconfigured-env guarding so public routes never crash when env vars are absent.
- Update `server/supabaseStatus.ts` to expose `getSupabaseAuthVerifierClient()` using `SUPABASE_URL` + `SUPABASE_ANON_KEY` (server-side `supabase.auth.getUser(token)` verification without needing the service-role key).

### Step B — Server-Side Auth Verification & Role Separation (`server/authResolution.ts`, `server/auth.ts`, `server/routes.ts`, `server/store.ts`)
- Remove all PBKDF2 password hashing (`hashPassword`, `verifyPassword`), HMAC cookie signing (`signSessionToken`, `verifySessionToken`, `setSessionCookie`, `clearSessionCookie`), and `/api/auth/login` + `/api/auth/register` routes.
- Extract Bearer token from `Authorization: Bearer <token>` on API requests and verify via `supabaseVerifier.auth.getUser(token)` (never unverified JWT decode).
- Implement pure, unit-tested `server/authResolution.ts`:
  - Resolves Studio user by `authUserId === supabaseUser.id` (or `id === supabaseUser.id`).
  - Rejects suspended accounts (`403`).
  - Supports safe existing-account linking (`!u.isSeedDemo && !u.authUserId && supabaseUser.emailConfirmed && u.email === normalizedEmail`) while blocking unverified email hijacking, cross-account claims (`409`), and seed placeholder hijacking.
  - Enforces Studio role separation on `POST /api/auth/onboarding`: any authenticated Supabase user (including existing `thrillz.org` users) can only self-onboard into `SELF_REGISTRATION_ROLES` (`client`, `registered_talent`, `independent_creative`, `crew_member`, `equipment_vendor`), defaulting strictly to `'client'`. Privileged roles (`super_admin`, `studio_admin`, `production_manager`, `project_manager`, `creative_director`, `finance_officer`, `represented_talent`) remain strictly admin-controlled.
- Strip legacy `passwordHash` from `data/studio-db.json` and `StoredUser` during store load/migration (`schemaVersion: '1d-supabase-auth'`).

### Step C — Frontend Auth Context, Token Forwarding & Recovery Flows
- Update `src/services/api.ts` to read the active Supabase session access token and attach `Authorization: Bearer <access_token>` to all `/api/*` requests, surfacing clear session-expiry errors on `401`.
- Update `src/context/AuthContext.tsx` to use `supabase.auth.getSession()`, `supabase.auth.onAuthStateChange(...)`, `signUp`, `signInWithPassword`, `signOut`, `resetPasswordForEmail`, `updateUser`, `resend`, and `completeStudioOnboarding`.
- Update `src/pages/auth/AuthPages.tsx`, `src/components/common/ProtectedRoute.tsx`, and `src/App.tsx`:
  - Remove hardcoded PBKDF2 demo password buttons.
  - Add email verification pending state & resend verification button.
  - Add `/auth/forgot-password`, `/auth/reset-password`, `/auth/callback`, and `/auth/onboarding` (for existing `thrillz.org` Supabase users signing into Studio for the first time).

### Step D — Additive SQL Migration & Complete RLS (`supabase/migrations/0004_shared_supabase_auth_and_rls.sql`)
- Strictly additive migration preserving all existing `thrillz.org` tables and policies:
  - Add `auth_user_id UUID UNIQUE REFERENCES auth.users(id) ON DELETE SET NULL`, `email_verified_at TIMESTAMPTZ`, and `auth_linked_at TIMESTAMPTZ` to `studio_profiles`.
  - Add `studio_current_profile_id()` and update `studio_has_role(TEXT[])` to resolve against `auth.uid()` safely for both new (`id = auth.uid()`) and linked (`auth_user_id = auth.uid()`) profiles.
  - Add `SECURITY DEFINER` RPC `studio_onboard_authenticated_user(...)` for verified self-onboarding & safe verified-email linking.
  - Enable RLS and enforce least-privilege `SELECT` / `INSERT` / `UPDATE` / `DELETE` policies across every `studio_*` table, closing all gaps from `0002`.

### Step E — Verification & Deployment Readiness
- Expand unit tests (`server/authResolution.test.ts` + `src/shared/domain.test.ts`) for token parsing, RBAC privilege guards, verified-email linking vs hijacking prevention.
- Co-execute `compile_applet` and `lint_applet`, restart dev server, and run `playwright-cli` browser verification across public routes, auth/recovery screens, and protected `/dashboard` + `/admin` API/route guards.
- Document Hostinger Node.js deployment env vars and deliver `SUPABASE_AUTH_MIGRATION_REPORT.md` with honest test reporting.
