# THRiLLZ Creative Studio (`studio.thrillz.org`)

Multidisciplinary creative production company website and creative operations management platform within the THRiLLZ ecosystem (`thrillz.org`).

## Core Architecture

- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS v4, React Router (`src/`).
- **Backend Server**: Express (`server.ts`, `server/`) providing REST endpoints (`/api/*`), signed HTTP-only session cookies, PBKDF2 password hashing, server-side RBAC enforcement, equipment conflict validation, and audit logging.
- **Database & Migrations**:
  - **PostgreSQL / Supabase Ready**: Versioned schema and least-privilege RLS migrations in `supabase/migrations/0001_phase1_foundation.sql` and `0002_rls_policies.sql` using an isolated `studio_*` table namespace so existing `thrillz.org` data is never overwritten.
  - **Local Persistent Runtime Store**: When Supabase environment credentials are not yet configured, `server/store.ts` persists operational data transactionally to `data/studio-db.json` with deterministic baseline data.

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

Run pure domain unit tests:

```bash
npm test
```

## Production Build & Hostinger Node.js Deployment

```bash
npm run build
NODE_ENV=production npm start
```

- Set `SESSION_SECRET` (32+ random characters) in Hostinger environment variables.
- Configure `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `VITE_SUPABASE_URL`, and `VITE_SUPABASE_ANON_KEY` after applying `supabase/migrations/*.sql` to your Supabase PostgreSQL instance.
- Never prefix `SUPABASE_SERVICE_ROLE_KEY` with `VITE_`.
