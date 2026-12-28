# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

Askbrief (package name `intoroot`, repo `Intoroot/briefkit`) is an open-source client briefing tool for freelancers and agencies. It lets you create structured briefs from templates, share them with clients via public links, collect submissions, manage projects/tasks, and handle client reviews — all self-hosted with PostgreSQL.

## Commands

```bash
# Dev server (port 3000, Turbopack)
npm run dev

# Database (PostgreSQL 16 via Docker, port 5433 → 5432)
docker compose up -d

# Schema — applied automatically on first docker boot; re-apply manually:
psql "$DATABASE_URL" -f db/schema.sql

# Build / lint
npm run build
npm run lint
```

Environment: copy `.env.example` → `.env`, set `DATABASE_URL` (default: `postgres://briefkit:briefkit@localhost:5433/briefkit`) and `SESSION_SECRET` (`openssl rand -hex 32`).

## Architecture

**Next.js 16** App Router with Tailwind CSS 4, raw PostgreSQL (`pg` pool), JWT sessions (`jose`), `bcryptjs` for passwords. No ORM. No middleware file — auth is checked in server components/actions.

### Data flow

```
Client components (lib/store/db.ts)
  → Server actions (app/actions/data.ts)
    → Raw SQL queries (lib/db.ts → pg Pool)
      → PostgreSQL
```

- **`lib/db.ts`** — single `pg.Pool` with `query()`, `queryOne()`, `tx()` helpers. All SQL is parameterized, written inline in actions.
- **`lib/store/db.ts`** — client-side data store (`'use client'`). Loads the full workspace into memory via `useSyncExternalStore`, mutations call server actions then refresh the cache.
- **`app/actions/data.ts`** — `'use server'` actions for all CRUD: briefs, clients, projects, tasks, submissions, reviews, tags, activity. Each action calls `requireWorkspaceId()` for auth.
- **`app/actions/auth.ts`** — login, signup, password reset actions.
- **`app/actions/public.ts`** — unauthenticated actions for public brief submission and client review pages.

### Auth

- **`lib/session.ts`** — JWT-based sessions in an httpOnly cookie (`briefkit_session`), 30-day expiry, HS256 signed with `SESSION_SECRET`.
- **`lib/auth.ts`** — `getUser()` / `requireUser()` — verifies session, loads user from DB, checks `password_changed_at` to invalidate sessions after password change.
- **`lib/server/workspace.ts`** — `getWorkspaceId()` / `requireWorkspaceId()` — resolves the current user's workspace, auto-creates one on first login.

### Public routes (no auth)

- **`/b/[token]`** — public brief form clients fill out (no account needed)
- **`/r/[token]`** — public review page for client approvals
- **`/login`, `/signup`, `/forgot-password`, `/reset-password`, `/onboarding`**

### Dashboard routes (auth required)

All under `/dashboard/` — briefs, clients, projects, tasks, submissions, activity, tags, team, settings, profile, organization.

### Key directories

- `db/schema.sql` — full PostgreSQL schema (213 lines), uses `pgcrypto` for UUIDs
- `lib/briefs/templates.ts` — 15+ built-in brief templates
- `lib/briefs/types.ts` — brief/question type definitions
- `components/` — organized by domain (briefs, clients, projects, tasks, reviews, submissions, ui, auth, landing, brand, onboarding)

### Security

The app sets strict security headers including CSP, HSTS (production), X-Frame-Options DENY. Rate limiting (`lib/rate-limit.ts`) and proxy-aware IP detection (`lib/client-ip.ts`, `lib/proxy-auth.ts`) are built in. `TRUST_PROXY=1` enables proxy header trust for Cloudflare Tunnel/nginx setups.

## Important notes

- Docker maps PostgreSQL to **port 5433** (not 5432) to avoid clashing with local Postgres.
- The `instant=false` option may be needed on `connection()` calls in Next.js 16 — check `node_modules/next/dist/docs/` for current API guidance.
- GitHub repo is `Intoroot/briefkit` (not `intoroot/askbrief`).
