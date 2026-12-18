# Architecture Decision Records

Why the load-bearing choices were made — including the alternatives we rejected, which the
code alone can't tell you. One immutable file per decision, [MADR](https://adr.github.io/madr/) format.

Conventions:

- Numbering: `NNNN-kebab-title.md`, sequential.
- **The rule up front**: a one-sentence `**Decision:**` right under the title, so a
  reader (human or agent) skimming mid-task gets the invariant without reading the file.
- Rejected options carry their one-line rejection reason inline in the options list —
  no separate pros/cons section.
- **Append-only.** A reversed decision gets a *new* ADR; the old one is marked
  `Status: superseded by [NNNN]` — never edited or deleted.
- Each ADR names its **Confirmation**: the executable check (test, helper, middleware) that
  enforces the decision, so it's a constraint, not a comment.

## Index

- [0001 — Session auth via httpOnly cookie, not Bearer tokens](0001-httponly-cookie-session-auth.md)
- [0002 — Active house from a cookie preference; DB membership is the authority](0002-active-house-cookie-db-membership-authority.md)
- [0003 — Money as integer cents](0003-money-as-integer-cents.md)
- [0004 — Next.js same-origin monolith, not a separate frontend + API](0004-nextjs-same-origin-monolith.md)
- [0005 — Audit trail via Prisma extension writing EntityRevision rows](0005-audit-trail-prisma-extension.md)
- [0006 — Optimistic concurrency via expected-state tokens → 409](0006-optimistic-concurrency-expected-state-tokens.md)
- [0007 — English-only codebase and database](0007-english-only-codebase-and-database.md)
- [0008 — Observability via Sentry with privacy-first defaults](0008-observability-sentry.md)
- [0009 — Activity › Detailed derives `before` on read; writes the audit extension cannot see record an explicit revision](0009-derived-before-and-explicit-revisions.md)
- [0010 — Scheduled jobs: daily Vercel Cron → secret-guarded route → idempotent reconciliation](0010-scheduled-jobs-vercel-cron.md)
- [0011 — Installable PWA with a static manifest; notices in Postgres; optional standard Web Push from a push-only service worker](0011-pwa-web-push.md)
- [0012 — Sensitive fields: an audit revision records that they changed, never their value](0012-sensitive-field-change-markers.md)
- [0013 — Sliding 30-day session; "Log out" signs out this device only](0013-sliding-session-per-device-logout.md)
- [0014 — Rust/Axum on Fly is the only app; one branch, and a merge to it deploys](0014-rust-only-repo-single-branch-ci-deploy.md)
- [0015 — Host: one always-on Fly machine in São Paulo, Neon in São Paulo, Cloudflare proxy in front](0015-hosting-fly-gru-neon-sao-paulo-cloudflare.md)
- [0016 — Deleting a payment follows the expense rule: who recorded it, who paid it, or a house admin](0016-payment-delete-same-rule-as-expenses.md)
