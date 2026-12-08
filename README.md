# THRiLLZ Creative Studio (`studio.thrillz.org`)

Multidisciplinary creative production company website and creative operations management platform within the THRiLLZ ecosystem (`thrillz.org`), initially operating across Delta State launch hubs (**Asaba**, **Warri**, **Abraka**, **Ughelli**).

## Core Architecture

- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS v4, React Router (`src/`), authenticating directly via `@supabase/supabase-js` against the shared THRiLLZ Supabase project (`src/lib/supabase.ts`).
- **Backend Server**: Express (`server.ts`, `server/`) providing REST endpoints (`/api/*`), server-side Supabase Auth Bearer token validation via `supabase.auth.getUser(token)`, Studio-isolated RBAC enforcement, equipment conflict validation, and audit logging.
- **Database & Migrations**:
  - **Shared THRiLLZ Supabase Project**: Strictly isolated `studio_*` namespace in `supabase/migrations/0001_phase1_foundation.sql` through `0004_shared_supabase_auth_and_rls.sql`. Links `studio_profiles` to `auth.users(id)` via `auth_user_id` and enforces least-privilege RLS via `auth.uid()` without modifying or altering existing `thrillz.org` tables.
  - **Local Operational Store**: `server/store.ts` persists Studio operational collections to `data/studio-db.json` with zero local password hashes (`passwordHash` removed).

## Five Integrated Business Divisions

1. **01. Production & Entertainment** (`/services/production`)
2. **02. Creative Media & Strategy** (`/services/creative-strategy`)
3. **03. Talent Management & Representation** (`/services/talent`, `/talent`)
4. **04. Equipment & Production Resources** (`/services/equipment`, `/equipment`)
5. **05. Experiences & Creative Activations** (`/services/experiences`)

## Local Development

```bash
npm install
cp .env.example .env
npm run dev
```

Run unit tests:

```bash
npm test
npx --yes tsx --test server/authResolution.test.ts
```

## Production Build & Hostinger Node.js Deployment

```bash
npm run build
NODE_ENV=production npm start
```

### Hostinger Environment Variables

Set these in the Hostinger Node.js Web App environment panel (note that `VITE_*` variables are baked into the client bundle at `npm run build` time, so configure them before running the build step):

- **Browser-Public Variables (safe for Vite client bundle)**:
  - `VITE_SUPABASE_URL` — existing `thrillz.org` Supabase project URL
  - `VITE_SUPABASE_ANON_KEY` — existing `thrillz.org` Supabase public anon / publishable key
  - `VITE_SUPABASE_AUTH_REDIRECT_URL` — optional explicit redirect origin (`https://studio.thrillz.org`)
- **Server-Only Variables (NEVER prefix with `VITE_` or commit to GitHub)**:
  - `SUPABASE_URL` — existing `thrillz.org` Supabase project URL
  - `SUPABASE_ANON_KEY` — existing `thrillz.org` Supabase anon key (used server-side by `auth.getUser(token)`)
  - `SUPABASE_SERVICE_ROLE_KEY` — strictly server-only, optional until server-side Postgres persistence requires admin access
  - `APP_URL=https://studio.thrillz.org`
  - `NODE_ENV=production`
  - `THRILLZ_SHARED_AUTH_ENABLED=true`

### Supabase Auth Dashboard Redirect URLs

In the existing `thrillz.org` Supabase project (**Authentication → URL Configuration**), add `studio.thrillz.org` alongside `thrillz.org` without removing existing `thrillz.org` URLs:

- `https://studio.thrillz.org/auth/callback`
- `https://studio.thrillz.org/auth/reset-password`
