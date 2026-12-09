# és'ilî

An event registration management system that turns manual, cross-party RSVP tracking into a single source of truth: attendees register and check their status through a private link; organizers review and manage the whole list in batches.

**Live demo:** https://r-khiong-esili.netlify.app

| You want to… | Go to |
|---|---|
| See it running | [r-khiong-esili.netlify.app](https://r-khiong-esili.netlify.app) — `/register` for the attendee flow, `/admin/login` for the read-only admin demo |
| Run it on your machine | [Run it locally](#run-it-locally), below |
| Read the spec | [`docs/PRD.md`](docs/PRD.md) — problem, scope, user stories, acceptance criteria, milestones |
| Understand why it is built this way | [`docs/decision-log.md`](docs/decision-log.md) — every product and technical decision with its trade-off |
| See what has shipped | [`CHANGELOG.md`](CHANGELOG.md) — delivery history by milestone |
| See how the work is run | [`CLAUDE.md`](CLAUDE.md) — the PM × AI working agreement: who decides what, and what must not regress |

> PM-led, AI-assisted. Scope, PRD, user stories, and acceptance criteria are authored PM-side; AI handles the implementation layer. Spec sign-off, acceptance, and deploy authorization stay with the PM.

---

## Run it locally

Prerequisites: Node 22 (see [`.nvmrc`](.nvmrc)), pnpm 10, and a [Supabase](https://supabase.com) project of your own.

```bash
pnpm install
```

Create `.env.local` in the repo root:

```bash
# Required — the app throws at startup without these two
NEXT_PUBLIC_SUPABASE_URL=https://<your-project>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=sb_publishable_...

# Optional — powers the one-click "View demo" button on /admin/login.
# Server-side only; never prefix these with NEXT_PUBLIC_
DEMO_ADMIN_EMAIL=...
DEMO_ADMIN_PASSWORD=...

# Optional — public URL printed into the QR code and share links.
# Falls back to the live demo URL when unset
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

Set up the database. This repo does not use the Supabase CLI; SQL is applied by hand in **Supabase Dashboard → SQL Editor**:

1. Create the two base tables, `events` and `registrations`, with the columns listed in [`lib/supabase/types.ts`](lib/supabase/types.ts). Their original `CREATE TABLE` statements were run in the Dashboard and are not yet in this repo; the files under `supabase/migrations/` only alter, grant, and protect tables that already exist.
2. Run every file in [`supabase/migrations/`](supabase/migrations/) in filename order. Each file is idempotent and its header comment explains what it changes and why.
3. Insert one row into `events`. The registration form always attaches to the most recently created event, and nothing in the repo inserts one for you. Its display details (date, venue, map link) come from [`lib/event.ts`](lib/event.ts), not from the row.
4. Create at least one admin user under **Authentication → Users**. Any authenticated user can sign in at `/admin/login`.
5. Optional: run [`supabase/seed.sql`](supabase/seed.sql) after the migrations. It inserts four registrations against that event (two submitted, one approved, one rejected) so the admin table is not empty on first load.
6. Optional, for the demo button: create a second user, put its credentials in `DEMO_ADMIN_EMAIL` / `DEMO_ADMIN_PASSWORD`, and make sure its email matches the one named in [`20260711000000_rsvp8_demo_admin_readonly.sql`](supabase/migrations/20260711000000_rsvp8_demo_admin_readonly.sql). That migration is what makes the demo session read-only at the database layer.

Then:

```bash
pnpm dev      # http://localhost:3000
pnpm build    # production build
pnpm lint     # eslint
```

`/register` is the attendee entry point; `/admin/login` is the organizer's.

## Problem

The problem comes from real large-scale event work. With no dedicated tooling, registration data has to be reconciled by hand across three parties — the client, the organizer, and the attendee — and neither timeliness nor consistency survives that. Organizers running 50+ attendees still default to Google Forms, spreadsheets, and email threads: no single source of truth, no self-service status lookup, and error-prone manual approval.

The MVP holds to the core flow:

- **Attendees** — fill in a form, get a private status link, check their approval status.
- **Organizers** — review the registration list, filter by status, and approve/reject in batches.

## User Flow

```mermaid
flowchart LR
    A([Attendee]) -->|1 fills form| R[/register/]
    R -->|2 insert + nanoid token| DB[(Supabase)]
    R -->|3 redirect| S[/status/:token/]
    S -->|status + QR| A

    O([Organizer]) -->|login| L[/admin/login/]
    L -->|Supabase Auth| DB
    O -->|batch approve / reject| AR[/admin/registrations/]
    AR -->|Server Action| DB
    AR -.->|Phase 2: on-site check-in| CI[Check-in]
```

## Features

| Flow | Status |
|------|--------|
| Register (`/register`) → submit → private status page (`/status/[token]`) | ✅ Live |
| Token-scoped status lookup (RPC; no public access to the full list) | ✅ Live |
| Admin login + registrations table + status filter + batch approve/reject | ✅ Live |
| Read-only admin demo — the real admin UI on seeded data, writes denied at the database layer | ✅ Live |
| Status page with QR code (token status URL, ready for on-site verification) | ✅ Live |
| On-site check-in (QR scan + manual check-in + search) | Phase 2 backlog |

## Tech Stack

| Layer | Choice |
|-------|--------|
| Framework | Next.js 16 (App Router) |
| Runtime | React 19 (Server Components by default) |
| Language | TypeScript (strict) |
| Styling | Tailwind CSS v4 (CSS-first `@theme`) |
| UI | shadcn/ui (`base-nova` preset, radix base) + lucide-react |
| Forms | react-hook-form + zod |
| Auth + DB | Supabase (Postgres, Row Level Security) |
| Hosting | Netlify (git-linked continuous deploy) |
| Package manager | pnpm |

## Decisions

Every trade-off is recorded with its cost in [`docs/decision-log.md`](docs/decision-log.md). The ones that shaped the product most:

- **Scope discipline: 8 → 4 → 3 user stories.** The original PRD scoped 8 stories; the MVP took 4 (register / review / status / check-in). Check-in was then moved to Phase 2 to protect a core loop that was 100% complete, so three shipped. Everything cut is recorded as *deferred, not dropped*.
- **Batch-only action model.** Three days after PRD v0.3 locked per-row + batch approval, the model was re-locked to batch-only — because organizers receive a batch and review a batch. A single write path keeps the idempotency logic written once and the status state machine simple. The pivot, its date, and its reasoning are all in the log.
- **Token-scoped reads via RPC.** The status page never reads the `registrations` table directly. A `SECURITY DEFINER` function `get_registration_by_token(token)` returns only the single matching row; anonymous `SELECT` on the table is revoked. This closes a PII-exposure hole (the public anon key could otherwise dump the whole list) while keeping the attendee flow working. See [`20260603120000_harden_registrations_rls.sql`](supabase/migrations/20260603120000_harden_registrations_rls.sql).
- **Role separation by design.** Anonymous users may only `INSERT` (register) and call the token RPC. Admin (authenticated) full-table access is granted separately, so the public and admin paths never overlap. The demo admin is carved out again with a restrictive RLS policy, so read-only is enforced by the database, not by disabled buttons.
- **Honest sprint accounting.** The build sprint was interrupted by a pre-scheduled trip and closed at 0 of 4 shipped, rather than retroactively extending its dates — a ScrumBut anti-pattern that distorts velocity and strips the retrospective of its value. Recovery ran as an explicitly labelled follow-on sprint.
- **Server Components by default.** Client components (`'use client'`) are used only where interaction requires it, such as the registration form.
- **Continuous deployment.** `main` auto-deploys to production on Netlify; pull requests get isolated deploy previews.

## Roadmap

Shipped work is recorded in [`CHANGELOG.md`](CHANGELOG.md); the full backlog is [`docs/PRD.md` §8](docs/PRD.md). Next up, in the PRD's order:

- **Email notifications** — approval and rejection results (milestone M5, not yet scheduled)
- **On-site check-in** — manual check-in first, then a camera QR scanner; both reuse the token status URL
- **Interactive demo sandbox** — demo-user writes with data reset and rate limiting
- **Calendar export** — `.ics` for approved attendees
- **Analytics** — registration and approval rates, landing-page funnel

---

## Author

**Renata Jiang** (r.khiong) — Product Manager.

[LinkedIn](https://www.linkedin.com/in/renatajiang) · [GitHub](https://github.com/r-khiong)
