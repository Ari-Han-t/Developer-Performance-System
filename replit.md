# Workspace

## Overview

pnpm workspace monorepo using TypeScript. Each package manages its own dependencies.

## Artifacts

- **prooftrack** (`artifacts/prooftrack`, web) — Developer accountability OS for CS students prepping for internships. Multi-user with Replit Auth (OIDC + PKCE). Login gate in `layout.tsx` via `useAuth()` from `@workspace/replit-auth-web`. Tracks LeetCode problems and GitHub commits, enforces daily targets with streak pressure and verdict statuses (Complete / Saved / Failed / Pending). Dark "pilot HUD" theme. React + Vite + wouter + react-query + recharts. Mounted at `/`.
- **api-server** (`artifacts/api-server`, api) — Express 5 API mounted at `/api`. Auth via Replit OIDC (openid-client + cookie-parser + session store in PostgreSQL). All routes require `req.isAuthenticated()` via `requireUser()` helper. Auth routes: `GET /auth/user`, `GET /login`, `GET /callback`, `GET /logout`. Routes: profile, challenge (+ templates + pause/resume/cancel), logs (today / proof / sync), dashboard (summary, streak, heatmap, weekly-trend, difficulty-mix, feed), integrations (leetcode/github preview). External fetchers for LeetCode public GraphQL and GitHub public events API (optional `GITHUB_TOKEN` env var). Anti-cheat: dedupes commit SHAs and filters junk messages.
- **mockup-sandbox** (`artifacts/mockup-sandbox`, design) — Component preview server mounted at `/__mockup`.

## Domain model

- Multi-user. Each user has a `users` row (id = Replit OIDC `sub` claim, varchar). Auth fields: email, firstName, lastName, profileImageUrl, updatedAt. Profile fields: displayName, leetcodeUsername, githubUsername, timezone. Sessions stored in PostgreSQL `sessions` table (TTL managed by authMiddleware). User row created/updated on OAuth callback via `upsertUser()`.
- One active `Challenge` per user with `dailyProblems`, `dailyCommits`, `requireProjectProof`, plus MVD ("minimum viable day") fallback thresholds.
- Challenge has a `status` lifecycle: `active` → (`paused` ↔ `active`) → `cancelled` | `completed`. Pause records `pausedAt` + `pauseReason`; resume backfills the pause window with `paused` daily logs, extends `endDate` + `durationDays` by the days off, and accumulates `totalPauseDays`. Cancel sets `active=false` and stores `cancelReason`.
- Per-day `DailyLog` keyed by `(challengeId, date)`. Status is recomputed on each sync/proof update: `complete` (all targets met) > `saved` (MVD met) > `pending` (today, not yet failed) > `failed` (past day, MVD not met). `paused` is a neutral status that does not break streaks and skips re-evaluation. Sync and proof endpoints reject (409) when the challenge is paused.
- LeetCode totals are cumulative; we capture a per-day baseline on first sync and count problems-solved-today as the delta.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- `pnpm --filter @workspace/api-server run dev` — run API server locally

See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details.
