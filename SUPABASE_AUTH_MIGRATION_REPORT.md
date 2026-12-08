# THRiLLZ Creative Studio — Shared Supabase Auth Migration Report

**Project**: `studio.thrillz.org`  
**Shared Identity Provider**: Existing `thrillz.org` Supabase Project (no new Supabase project created)  
**Migration Plan**: `SUPABASE_AUTH_MIGRATION_PLAN.md`

---

## 1. Architecture Comparison (Before vs After)

| Layer | Before (Legacy Custom Auth) | After (Shared THRiLLZ Supabase Auth) |
| --- | --- | --- |
| **Credential Store** | `passwordHash` (`scrypt`/`PBKDF2-SHA512`) inside `data/studio-db.json` | Delegated strictly to existing `thrillz.org` Supabase Auth (`auth.users`) |
| **Session Mechanism** | Custom `HMAC-SHA256` signed HttpOnly cookie (`thrillz_studio_session`) signed with `SESSION_SECRET` | Supabase Auth JWT sessions managed client-side by `@supabase/supabase-js` (`persistSession`, `autoRefreshToken`, `detectSessionInUrl`) |
| **Login & Signup Routes** | `POST /api/auth/login` & `POST /api/auth/register` on Express | Removed (`404`). Browser uses `supabase.auth.signInWithPassword()` & `supabase.auth.signUp()` |
| **Server Request Validation** | Express middleware verifying custom HMAC cookie | Express `attachSupabaseAuth` & `requireAuth` extract Bearer token and call `supabase.auth.getUser(token)` against live Supabase Auth |
| **User Identity Root** | Local `u_*` JSON IDs and optional `thrillzUserId` | Supabase `auth.users.id` (`authUserId` / `auth_user_id`), preserving existing `studio_profiles.id` via safe mapping |
| **Password Recovery & Verification** | Not supported natively | Full `/auth/forgot-password`, `/auth/reset-password` (`PASSWORD_RECOVERY`), `/auth/callback`, and verification email resend flows |
| **Role Isolation** | Local JSON roles (`roles[]`) | Strict `SELF_REGISTRATION_ROLES` on `/api/auth/onboarding`; existing `thrillz.org` users never auto-receive Studio admin/staff/represented roles |
| **Demo Shortcuts** | Quick-fill buttons with hardcoded password in `LoginPage` | Removed completely; all 7 seed records tagged `isSeedDemo: true` and stripped of `passwordHash` |

---

## 2. Files Changed & Created

### Backend & Security
- `server/authResolution.ts` *(Created)*: Pure, unit-tested resolution & role-isolation module (`extractBearerToken`, `resolveOrLinkStudioUser`, `buildOnboardedStudioUser`, `validateAssignableStudioRoles`).
- `server/authResolution.test.ts` *(Created)*: Unit tests covering Bearer parsing, email-verified linking, seed/cross-account hijack blocking, `thrillz.org` role isolation, and assignable role validation.
- `server/auth.ts` *(Rewritten)*: Removed all PBKDF2 and HMAC cookie code; added `verifySupabaseBearerToken` (using `auth.getUser(token)`), `attachSupabaseAuth`, `requireAuth`, `requirePermission`, and `requireAnyRole`.
- `server/supabaseStatus.ts` *(Updated)*: Added `getSupabaseAuthVerifierClient()` using `SUPABASE_URL` + `SUPABASE_ANON_KEY` (with fallback to `VITE_SUPABASE_ANON_KEY`), `supabaseAuthReady`, and client cache invalidation if env keys rotate.
- `server/store.ts` *(Updated)*: Removed `passwordHash` from `StoredUser` and seed definitions, added `isSeedDemo: true` on baseline seed accounts, added automatic `1d-supabase-auth` JSON migration stripping `passwordHash` fields.
- `server/routes.ts` *(Updated)*: Replaced cookie middleware with `attachSupabaseAuth`, removed `/api/auth/login`, `/api/auth/register`, and `/api/auth/logout`, updated `GET /api/auth/me`, added `POST /api/auth/onboarding` & `POST /api/auth/audit-event`, locked `thrillzUserId` against tampering once `authUserId` is bound, and enforced valid roles + last-`super_admin` protection on `PATCH /api/admin/users/:id/roles`.
- `server/services/ecosystemBridge.ts` *(Updated)*: `sharedAuthReady` checks `sys.supabaseAuthReady && sys.supabaseClientReady`.

### Frontend
- `src/lib/supabase.ts` *(Created)*: Shared `@supabase/supabase-js` client (`persistSession: true`, `autoRefreshToken: true`, `detectSessionInUrl: true`, graceful null fallback if env unconfigured, `getAuthRedirectUrl`).
- `src/services/api.ts` *(Updated)*: Added `ApiError`, automatic Bearer header injection from `supabase.auth.getSession()`, single automatic `refreshSession()` retry on `401`, and `api.auth.me()` / `completeOnboarding()` / `logAuthAuditEvent()`.
- `src/context/AuthContext.tsx` *(Updated)*: Full Supabase session hydration, `onAuthStateChange` subscription (`SIGNED_IN`, `SIGNED_OUT`, `TOKEN_REFRESHED`, `PASSWORD_RECOVERY`), automatic metadata onboarding (`studio_pending_onboarding`) or fallback redirect to `/auth/onboarding`, plus `requestPasswordReset`, `updatePassword`, and `resendVerificationEmail`.
- `src/components/common/ProtectedRoute.tsx` *(Updated)*: Redirects `onboardingRequired` sessions to `/auth/onboarding` and expired/unauthenticated sessions to `/auth/login`.
- `src/pages/auth/AuthPages.tsx` *(Rewritten)*: Removed demo quick-fill buttons; implemented `LoginPage` (with forgot password & verification resend), `RegisterPage` (with verification confirmation state), `StudioOnboardingPage`, `ForgotPasswordPage`, `ResetPasswordPage`, and `AuthCallbackPage`.
- `src/App.tsx` *(Updated)*: Added `/auth/forgot-password`, `/auth/reset-password`, `/auth/callback`, and `/auth/onboarding`.
- `src/pages/admin/AdminPages.tsx` *(Updated)*: Added live `Supabase Auth Verifier` readiness indicator in Admin Settings.
- `src/config/ecosystem.ts` *(Updated)*: Updated `shared_auth` hook descriptor to `implemented_contract`.
- `src/shared/types.ts` *(Updated)*: Added `authUserId`, `emailVerifiedAt`, `supabaseAuthReady`.

### Database Migration, Configuration & Documentation
- `supabase/migrations/0004_shared_supabase_auth_and_rls.sql` *(Created)*: Additive SQL migration adding `auth_user_id`, `email_verified_at`, and `auth_linked_at` to `studio_profiles`; mapping `auth.uid()` safely; preventing privilege escalation via column triggers and `studio_onboard_authenticated_user(...)` RPC; fixing the `studio_projects_select` ambiguous column bug; enabling RLS across all remaining `studio_*` tables while leaving all `thrillz.org` tables untouched.
- `.env.example`, `package.json`, `README.md`, `DEVELOPMENT_STATUS.md`, `SUPABASE_AUTH_MIGRATION_PLAN.md` *(Updated/Created)*.

---

## 3. Role Separation & Security Safeguards

1. **Parent Platform vs Studio Role Isolation**:
   - A `thrillz.org` user signing in with valid Supabase credentials does **not** automatically receive a Studio account or privileged role (`super_admin`, `studio_admin`, `production_manager`, `represented_talent`, `finance_manager`, `cms_editor`).
   - First-time THRiLLZ users entering Studio are routed to `/auth/onboarding` (`POST /api/auth/onboarding`) where only `SELF_REGISTRATION_ROLES` (`client`, `registered_talent`, `independent_creative`, `crew_member`, `equipment_vendor`) can be selected.
   - `registered_talent` onboarding always creates a `pending_verification` talent record; promotion to `represented_talent` remains strictly admin-controlled.
2. **Verified-Email Profile Linking & Anti-Hijack Guards**:
   - Server resolves by `authUserId` first.
   - Email-based fallback linking runs **only** when Supabase confirms `email_confirmed_at` is present, target `isSeedDemo !== true`, and target does not already hold a different `authUserId` (otherwise returns `409 Conflict`).
3. **Database-Level Column & RLS Protection (`0004`)**:
   - `BEFORE UPDATE` triggers block non-admin users from modifying `roles`, `status`, `auth_user_id`, `thrillz_user_id` on `studio_profiles`, or `representation_status`, `verified_by`, `verified_at`, `featured` on `studio_talents`.
   - `studio_*` tables never query or mutate parent `thrillz.org` tables.
4. **Secret Hygiene**:
   - Browser bundle uses only `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
   - Server uses `SUPABASE_URL` + `SUPABASE_ANON_KEY` for `auth.getUser(token)` and reserves `SUPABASE_SERVICE_ROLE_KEY` exclusively for optional server-side admin operations.

---

## 4. Hostinger Node.js Deployment & Supabase Rollout Checklist

### Hostinger Environment Variables
Configure before running `npm run build` (Vite inlines `VITE_*` during build):
- **Client-safe (`VITE_*`)**:
  - `VITE_SUPABASE_URL` *(same URL as `thrillz.org`)*
  - `VITE_SUPABASE_ANON_KEY` *(public anon/publishable key of `thrillz.org`)*
  - `VITE_SUPABASE_AUTH_REDIRECT_URL=https://studio.thrillz.org` *(optional explicit callback origin)*
- **Server-only (NEVER prefix with `VITE_`)**:
  - `SUPABASE_URL`
  - `SUPABASE_ANON_KEY`
  - `SUPABASE_SERVICE_ROLE_KEY` *(strictly server-only, optional)*
  - `APP_URL=https://studio.thrillz.org`
  - `NODE_ENV=production`
  - `THRILLZ_SHARED_AUTH_ENABLED=true`

### Existing `thrillz.org` Supabase Project Settings
1. Apply `supabase/migrations/0001_phase1_foundation.sql` through `0004_shared_supabase_auth_and_rls.sql` in order using Supabase CLI or SQL Editor.
2. In **Authentication → URL Configuration**, add these **Redirect URLs** alongside existing `thrillz.org` entries:
   - `https://studio.thrillz.org/auth/callback`
   - `https://studio.thrillz.org/auth/reset-password`

---

## 5. Verification Summary & Scope Notes

### Executed After Final Code Changes
- **Unit Tests (`npx --yes tsx --test src/shared/domain.test.ts server/authResolution.test.ts`)**: Passed (`13/13`).
- **Build & Typecheck (`compile_applet` + `tsc --noEmit`)**: Succeeded with 0 errors.
- **API & Persistence Security Checks**:
  - `GET /api/health` returned `200 OK` (`supabaseClientReady: true`, `supabaseAuthReady: true`, `sharedAuthReady: true`).
  - `POST /api/auth/login` removed (`404`).
  - `POST /api/auth/onboarding` unauthenticated returned `401 authentication_required`.
  - `GET /api/dashboard/summary` with forged JWT returned `401 session_invalid_or_expired` from live `supabase.auth.getUser(token)`.
  - `GET /api/admin/overview` unauthenticated returned `401 authentication_required`.
  - `data/studio-db.json` contains `0` `passwordHash` occurrences (`schemaVersion: "1d-supabase-auth"`).
  - Built client assets (`dist/assets/*.js`) contain zero `SUPABASE_SERVICE_ROLE_KEY` secret values.
- **Headless Browser Verification (`playwright-cli` on `http://localhost:3000`)**:
  - Verified `/`, `/dashboard` & `/admin` unauthenticated redirects to `/auth/login`, `/auth/login` (desktop & mobile `390x844`), `/auth/register`, `/auth/forgot-password`, and `/auth/reset-password` with zero console errors.

### Not Executed Directly in This Workspace
- **Remote SQL Execution of `0004_shared_supabase_auth_and_rls.sql`**: Migration SQL was authored and reviewed in-repo but not pushed directly against the live shared `thrillz.org` Postgres instance to avoid unapproved remote schema changes.
- **Live Email Inbox Click-Through**: Email verification confirmation links and password-reset recovery links depend on receiving external emails from Supabase Auth after redirect URLs are registered on `studio.thrillz.org`.
