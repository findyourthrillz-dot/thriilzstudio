# THRiLLZ Creative Studio — Development Status

**Current Phase**: Phase 1D (Shared THRiLLZ Supabase Auth & Security Migration Complete; Ready for Phase 2)  
**Target Domain**: `studio.thrillz.org`  
**Parent Ecosystem**: `https://thrillz.org`  
**Default Localisation**: Asaba, Delta State, Nigeria · `NGN` · `Africa/Lagos`

## Completed Features

- **Official THRiLLZ Brand Alignment**:
  - Inherited official `thrillz.org` visual system (`public/assets/thrillz-logo.svg`, `public/favicon.svg`, `#0A0A0A` obsidian canvas, `#121212` surface, `#181818` elevated cards, `#FFFFFF` ink, `#FF4D00` Flame Orange accent with `#0A0A0A` WCAG AA button ink, `#F59E0B` official star-seal amber, `Satoshi` + `Outfit` + `JetBrains Mono`).
  - Shared brand & ecosystem architecture in `src/config/ecosystem.ts` and `src/config/brand.ts`, plus cross-platform navigation returning to `thrillz.org`, `/discover`, `/trail`, and `/apply/partner`.
- **Delta State Geographical Foundation & Configurable Coverage**:
  - Removed Lagos defaults across seed records, onboarding forms, enquiries, vendor listings, CMS defaults, and SQL defaults.
  - Established launch-city hierarchy: **1. Asaba** (Primary), **2. Warri** (Simultaneous), **3. Abraka** (Supported Expansion), **4. Ughelli** (Supported Expansion).
  - Live division-by-city service coverage matrix (`GET /api/public/coverage` & `PATCH /api/admin/settings/coverage`), dynamically deriving Talent and Equipment availability from verified talent and approved inventory locations while allowing Admin expansion to additional cities.
- **Shared THRiLLZ Supabase Authentication & Studio Role Isolation**:
  - Replaced legacy PBKDF2-SHA512 password hashing and HMAC-SHA256 cookie sessions with `@supabase/supabase-js` authentication pointing to the **existing `thrillz.org` Supabase project** (`src/lib/supabase.ts`, `src/context/AuthContext.tsx`, `src/pages/auth/AuthPages.tsx`).
  - Removed `/api/auth/login`, `/api/auth/register`, `SESSION_SECRET`, and `passwordHash` fields from `data/studio-db.json` (migrated to schema `1d-supabase-auth` with `isSeedDemo: true` markers).
  - Server verifies every Bearer token via `supabase.auth.getUser(token)` (`server/auth.ts`, `server/supabaseStatus.ts`), never trusting unverified JWT claims or client-supplied user/role values.
  - Strictly isolates Studio roles from parent `thrillz.org` roles via `server/authResolution.ts`, `/api/auth/onboarding`, `/auth/onboarding`, verified-email linking guards, seed-account hijacking blocks, and last-`super_admin` retention enforcement.
  - Added complete password recovery, callback handling, email verification resend, and expired-session refresh-and-redirect flows (`/auth/forgot-password`, `/auth/reset-password`, `/auth/callback`, `/auth/onboarding`).
- **Database Schema & Comprehensive RLS**:
  - Additive migrations `supabase/migrations/0001_phase1_foundation.sql`, `0002_rls_policies.sql`, `0003_phase1c_ecosystem_alignment.sql`, and `0004_shared_supabase_auth_and_rls.sql`.
  - Migration `0004` adds `auth_user_id` / `email_verified_at` / `auth_linked_at` to `studio_profiles`, updates `studio_current_profile_id()` and `studio_has_role()` to resolve via `auth.uid()`, adds `studio_onboard_authenticated_user(...)`, enforces column-level protection triggers (`studio_profiles`, `studio_talents`), fixes `studio_projects_select`, and enables RLS across all `studio_*` tables without altering any `thrillz.org` tables or policies.
- **Automated Unit Tests**:
  - `src/shared/domain.test.ts` and `server/authResolution.test.ts` (13 unit tests total) validating Bearer token parsing, Studio role isolation, email-verified linking, seed-hijack protection, RBAC, NGN kobo math, phone validation, equipment overlap rejection, and Delta launch-city coverage.

## Pending Rollout Steps (External Operations)

- **Apply Migration `0004` to Shared `thrillz.org` Supabase Database**: Run `supabase/migrations/0004_shared_supabase_auth_and_rls.sql` against the existing `thrillz.org` Supabase database via Supabase CLI or SQL Editor.
- **Supabase Auth Redirect URLs**: Add `https://studio.thrillz.org/auth/callback` and `https://studio.thrillz.org/auth/reset-password` (plus local dev URLs as needed) in Supabase **Authentication -> URL Configuration** without removing `thrillz.org` URLs.
- **Operational Persistence Migration**: While authentication now validates live against Supabase Auth, operational Studio collections (`projects`, `enquiries`, `rentals`, `talents`, `equipment`) still persist in `data/studio-db.json` until the Phase 2 server Postgres repository adapter is wired.
- **Parent `thrillz.org` Schema Inspection**: Direct cross-app reads/writes on parent bookings, business tables, and `THRiLLZ TRAIL` require parent repository/Supabase access.

## Next Phase Tasks (Phase 2–5 Roadmap)

- Phase 2: Full Postgres/Supabase operational adapter, quotation builder, PDF brief/proposal generation, milestone & task boards, document storage buckets.
- Phase 3: Production call sheet generator, crew & talent conflict-checked scheduling matrix.
- Phase 4: Equipment handover/return condition inspection checklists and damage ledger.
- Phase 5: Automated NGN/multi-currency invoicing, payment gateway webhooks, commission settlements, and financial analytics.
