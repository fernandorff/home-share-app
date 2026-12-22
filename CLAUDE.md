# Claude Code Preferences

## Response Format
- Show the active skills at the start: `**Skills ativas:** skill-name`

## Project

**Home Share** (formerly "La Casa das Bolitas"): a **shared-expenses** app for one house.
A **Rust/Axum server** (`server/`) serves the JSON API and the React web app built by **Vite** (`src/`), **same-origin**.
Production: Fly.io (São Paulo) + Neon (São Paulo) + Cloudflare. The old Next.js version lives in the
`fernandorff/home-share-next` repository.

- **English EVERYWHERE**: code, comments, error messages, database (schema without `@map`) and page URLs.
  UI text only through i18n (`src/messages/`, EN/PT/ES/FR); API errors carry a `code` that the client translates
  (`ApiErrors`/`CsvErrors` namespaces, `useApiError` hook).
- **Auth**: **httpOnly cookie** `homeshare_session` (JWT HS256), **NOT** Bearer. Login and register set the cookie and
  return only `{ user }` (the token goes in the cookie). Creating or changing the password is `POST /api/auth/password`:
  it needs a session, renews the cookie and returns `{ ok: true }`.
  30-day sliding session (ADR 0013): `POST /api/auth/logout` signs out this device only;
  `POST /api/auth/logout-all` revokes all of them (bumps `sessionVersion`).
  **Google sign-in** (OAuth) at `/api/auth/google[/callback]`, guarded by `GOOGLE_CLIENT_ID/SECRET` (same session cookie).
- **Active house**: httpOnly cookie `homeshare_group` (a preference; the membership in the database is the
  authority). Switching houses = `POST /api/groups/active` `{ groupId }`. **No X-Group-Id header.**
  In Rust: the `Session` (`server/src/auth.rs`) and `ActiveHouse` (`server/src/house.rs`) extractors.
  The house a request reads or writes NEVER comes from the body. The only endpoint that accepts `groupId` is the switch
  above, which checks the membership. `expectedGroupId`, on some writes, only rejects a stale form (409); it never
  picks the house.
- **Money**: integer cents (`server/src/money.rs`; on screen, `lib/currency`: toCents/fromCents/splitCents);
  `Decimal(10,2)` in the database → `amount`/`participant.amount` serialize as a **string** in JSON
  (balances come as a number). Exact comparisons, no epsilon.
- **Same-origin**: no CORS in the code. The front end uses the `lib/api` wrapper (cookies are automatic).

## Structure

```
server/                   # Rust/Axum: API (/api/*), static web app (dist/), daily jobs, push
├── src/main.rs           # routes and layers (session gate on /api, security headers, gzip)
├── src/routes/           # one file per route group (expenses, groups, balances, push, jobs, …)
├── src/rate_limit.rs     # rate limit, called inside the handlers (login, register, join, …)
└── src/auth.rs, house.rs, money.rs, db.rs, config.rs, …
src/                      # React web app (Vite)
├── vite/                 # main.tsx (entry), routes.tsx (react-router), shims/ (link, navigation)
├── app/
│   ├── auth/**           # public pages (login, register)
│   └── (app)/**          # logged-in area (expenses, balances, shopping, catalogs, activity, house, settings, …)
├── components/           # ui/ (retro-mono design system), app/ (AppChrome, Onboarding), expenses/, …
├── lib/                  # api (client), session, format, members, currency, …
└── messages/             # i18n EN/PT/ES/FR
prisma/                   # schema.prisma + migrations (Prisma only as the migration tool)
```

## Conventions
- UI: 4 themes (`src/lib/theme.ts`) that swap only tokens (colors, fonts, radii), never the layout. The default theme is
  retro editorial mono: monospaced, `tabular-nums`, dotted rules, 1 "stamp" accent.
  Mobile-first; entrance animations (`reveal`/`revealDelay`) + skeletons, behind `prefers-reduced-motion`.
- Input validation in the routes (limits: description 200, notes 1000, CSV 1000 rows/1MB).
- Gates (CI runs them too): `npx tsc --noEmit`, `npm run lint`, `npm run test` (vitest), `npm run build` (Vite) and
  `cargo test --manifest-path server/Cargo.toml`. These do not touch a database. CI runs `cargo test` with
  `--features db-tests` (the tenant-isolation suite, spec 014) on a throwaway `homeshare_test` database in the job's own
  Postgres. The suite refuses any database that is not local with a name ending in `_test`, and refuses a set `SENTRY_DSN`.
  CI also checks that the migrations reproduce the schema, and runs the browser tests (`e2e/*.spec.ts`, Playwright +
  Chromium) against the Rust server serving `dist/`, on a throwaway `homeshare_e2e` database; if they fail, there is no
  deploy. Do not install Playwright's Chromium locally (browser rule): CI is the proof.
  To run locally, use a throwaway Postgres (never `homeshare_dev` or production):
  ```sh
  docker run -d --rm --name homeshare-test-pg -e POSTGRES_PASSWORD=postgres -p 127.0.0.1:5442:5432 postgres:16-alpine
  DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:5442/homeshare_test npx prisma migrate deploy
  TEST_DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:5442/homeshare_test \
    cargo test --manifest-path server/Cargo.toml --features db-tests
  docker stop homeshare-test-pg
  ```
- **One branch only: `main`.** Work on a short branch → PR to `main` (CI runs the gates) → merge = deploy:
  CI applies the pending migrations to the production database, runs `flyctl deploy` and checks `/api/health?db=1`.
- Schema changes only through **migrations** (`prisma/migrations`; CI fails without one). Migrations are **additive**:
  the old server keeps running on the new schema until the deploy replaces it.
- Dates: a day without a time is stored as noon UTC (`T12:00:00`); the screen shows the browser's time zone and the
  export formats in UTC.
- **Why the architecture is the way it is** (with rejected alternatives): `docs/decisions/` (ADRs, MADR, append-only),
  indexed in that folder's `README.md`. Before changing an area that has an ADR, read it (0014 supersedes 0004).
- **Non-trivial feature** = spec first: `docs/specs/NNN-name/` (copy `_TEMPLATE`;
  verifiable EARS criteria, tasks with file path + `_Requirements:_`).
