# és'ilî — Product Requirements Document

> **Author:** Renata Jiang (r.khiong)
> **Created:** 2026-04-16 · **Last updated:** 2026-09-02
> **Status:** Active
> **Version:** 0.7 (supersedes v0.6 / v0.5 / v0.4 / v0.3 / v0.2 / v0.1)

---

## 1. Overview

### Problem Statement

Event organizers managing 50+ attendees still default to Google Forms plus manual email follow-up for registration and approval. This workflow creates several pain points:

- No centralized view of registration status (pending / approved / rejected)
- Manual email communication for approval results is time-consuming and error-prone
- No standardized check-in method — organizers resort to printed lists or manual name-checks
- Attendees have no self-serve way to check their application status

### Product Summary

és'ilî is a lightweight event registration and guest-management tool. Organizers collect applications, review and approve/reject attendees in batch, and verify attendees on-site — replacing the fragmented Google Form + email + spreadsheet workflow with a single streamlined system.

### Visibility Layer

Around 90% of this product sits behind an admin login, so a first-time visitor arriving at the public URL saw a registration form and nothing else — neither the review workflow the product exists for, nor the reasoning behind how it works. A **visibility layer** closes that gap without changing the product itself: a **read-only admin demo** and the **root landing**. Neither is a user story; see the non-story tracks at the end of §4.

---

## 2. Goals & Non-Goals

### Goals (Phase 1 MVP)

| # | Goal | Success Criteria | Status |
|---|------|-----------------|--------|
| G1 | Attendees can submit a registration form | Submission completes without errors; duplicate email is blocked | ✅ Shipped |
| G2 | Organizers can review and approve/reject in batch | A batch decision on N selected rows is one Server Action issuing one SELECT and one UPDATE, independent of N — verified against the 4-row seed | ✅ Shipped |
| G3 | Approved attendees receive a unique QR code | QR renders on the status page immediately after approval | ✅ Shipped |
| G4 | Organizers can verify and check in attendees on-site | Organizer can mark an approved attendee as checked-in from the admin view | ↪ Moved to Phase 2 (2026-07-07); QR verification-ready state shipped via RSVP-5 |
| G5 *(v0.4)* | A first-time visitor can grasp the product and its decision trail from one URL | A non-technical reader states the product's purpose + two key decisions within 3 minutes; admin workflow visible without requesting credentials | ✅ Shipped — read-only admin demo (2026-07-14) + root landing (2026-08-04) |
| G6 *(v0.5)* | Attendees learn the review outcome without polling the status page | An approved / rejected attendee receives an email carrying the decision and their status-page link | 🔜 RSVP-7 |

### Non-Goals (Phase 1)

| Item | Rationale |
|------|-----------|
| Business card file upload | Dropped from MVP (v0.3) — no storage/RLS overhead; reconsider in Phase 2 if a real need surfaces |
| Camera-based QR scanner | On-site verification deferred with RSVP-6 to Phase 2; QR already encodes the token status URL, so the scanner reuses it without backend changes |
| ~~Email notifications~~ *(promoted in v0.5)* | **No longer a Non-Goal** — promoted into Phase 1 as **RSVP-7** (§4). The Gmail-SMTP-over-Resend assessment made before the original deferral carries forward |
| SMS notifications | Still deferred to Phase 2 — needs a paid gateway and per-country number handling; email covers the notification need for this audience |
| Per-record notification resend | *(v0.5)* Deferred to **Phase 1.5** per RSVP-7 trade-off (b): a failed send is logged only, with no operator-facing retry in this version |
| Automated filtering rules | MVP uses manual review; rule-based filtering needs a TA-definition UI; Phase 2 |
| Free-text search in dashboard | Status filter is sufficient for MVP; keyword search deferred to Phase 2 |
| Pagination in dashboard | *(realigned in v0.4)* Not built in MVP — dataset is small; select-all scopes to the rendered page. Pagination (50/page) moves to Phase 2 with search |
| Interactive demo sandbox *(v0.4)* | The read-only demo delivers ~80% of the experience at ~1/3 the cost with zero data-pollution risk — concurrent visitors cannot corrupt each other's seeded data. A sandbox with data reset stays in the Phase 2 backlog |
| Calendar integration | Nice-to-have, not critical to the registration-to-check-in flow |
| Multi-event UI | Schema is multi-event ready; a single event is seeded; multi-event UI deferred |
| Attendee account system | Attendees access status via a unique token URL — no login |
| Landing-page analytics / SEO | Out of scope per project-level exclusions (CLAUDE.md §8.9) |

---

## 3. User Personas

### Organizer
| Attribute | Description |
|-----------|-------------|
| Who | Event host (marketing team, community manager, event-agency PM) |
| Goal | Manage the guest list: review applications, control entry, verify attendance on-site |
| Current Solution | Google Form → spreadsheet → manual email → printed list for check-in |
| Pain Points | No batch approval; no real-time status; manual, error-prone check-in |

### Attendee
| Attribute | Description |
|-----------|-------------|
| Who | Professional or community member who wants to attend |
| Goal | Apply, know whether approved, get proof of entry |
| Current Solution | Fill Google Form → wait for email → may miss it / not know the timeline |
| Pain Points | No visibility into status; no standardized entry confirmation |

### First-time visitor *(added in v0.4)*
| Attribute | Description |
|-----------|-------------|
| Who | Someone evaluating the product from the public URL, with no account and no prior context |
| Goal | Understand what the product does, how the flow works, and why it is built this way — in minutes |
| Current Solution | Opens the live URL → sees only a registration form; the review workflow and the reasoning are invisible |
| Pain Points | No credentials for the admin side; the reasoning lives in commit history and external documents |

---

## 4. User Stories & Acceptance Criteria

> Jira keys in parentheses map each story to the live board. AC blocks here are the
> source of truth; the paste-ready Jira versions are in §10.

### RSVP-3 — Registration Form (Attendee)

> **As an** Attendee, **I want to** fill out a registration form, **so that** I can apply to attend the event.

**Acceptance Criteria**
- Form contains: Full Name (required), Email (required), Phone (required), Company / Organization (optional)
- Submission blocked if required fields are empty; inline validation messages shown
- Duplicate email check: if the email already exists for the event, show "This email has already been registered"
- On success, redirect to the Status Page with a persistent unique token URL (`/status/{token}`)
- Status URL shown with the prompt: "Bookmark this page to check your application status"

**Status:** ✅ Done — built, RLS hardened (token-scoped RPC), deployed live.

---

### RSVP-4 — Review & Batch Approval (Organizer)

> **As an** Organizer, **I want to** review all registrations and approve or reject applicants in batch, **so that** I can efficiently manage event attendance.

**Acceptance Criteria** *(realigned to as-built in v0.4; see decision note below)*
- Organizer accesses `/admin/*` via Supabase Auth (single admin account for MVP; SSO / multi-role → Phase 2)
- Dashboard table columns: Select (checkbox) | Name | Email | Phone | Company | Status | Remark (read-only) — plus a per-row link to the attendee's status page for approved rows (shipped with RSVP-5)
- **Batch-only action model:** multi-select via checkboxes → "Approve Selected" / "Reject Selected" in the toolbar. No per-row Approve/Reject buttons; selecting a single row is the single-row operation (same path)
- "Select All" selects the currently rendered page (table is single-page in MVP — pagination deferred to Phase 2)
- Confirmation dialog before any batch action — e.g., "Approve 12 selected applicants?" — with sonner toast on completion
- Status filter: Pending / Approved / Rejected / All (default All)
- Default sort: submission time, newest first
- Idempotent batch: only rows whose status actually changes are updated; same-status rows are a no-op (no error). Approve/Reject are reversible
- Status changes auto-saved on confirm; no separate "Save" button
- `status_updated_at` is written only on a real status transition (explicit app-level write in the Server Action; no DB trigger)

> **Decision note (2026-06-09 pivot):** v0.3 specified per-row Approve/Reject buttons *plus*
> batch actions. Locked to **batch-only** before implementation: it mirrors how organizers
> actually work (review a batch, decide a batch), keeps one write path, and simplifies the
> state machine. Recorded in `docs/decision-log.md`.

**Out of scope (this story):** full auth (SSO, roles) → Phase 2 · free-text search → Phase 2 · CSV export → Phase 2 · concurrent-edit conflict resolution → Phase 2 · inline Remark editing → Phase 2

**Status:** ✅ Done — batch-only dashboard live behind Supabase Auth; RLS policies + table GRANT applied (migration `20260611000000_rsvp4_admin_access.sql`).

---

### RSVP-5 — Application Status Page + QR Code (Attendee)

> **As an** Attendee, **I want to** check my application status and receive a QR code after approval, **so that** I know whether I'm in and can check in on-site.

**Acceptance Criteria** *(realigned to as-built in v0.7 — the v9 rebuild of 2026-07-31 replaced the three-state page this section originally specified)*
- Each attendee has a unique, persistent URL: `/status/{token}` (token = nanoid)
- Dark single-column page. In every state the eyebrow reads `Registration submitted` and the heading `We've received your registration`; the decision is carried by the timeline, not the heading
- A **save-link box** shows the status URL with a copy button
- A **three-step timeline** — `Submitted → Reviewed → Approved` or `Submitted → Reviewed → Rejected` — each step a dot plus a label. `Submitted` carries the submission timestamp; `Reviewed` is a visual waypoint only and is never a stored value; unreached steps render muted with an em dash

| DB value | Timeline | Extra |
|----------|----------|-------|
| `pending` | `Submitted` done; `Reviewed` and the decision step unreached | — |
| `approved` | All three done, final step **Approved** | QR code below the timeline with "Show this QR code at check-in" |
| `rejected` | All three done, final step **Rejected** | — |

- The DB value `pending` never reaches the screen; it renders as `Submitted`. Dot colours are the status tokens in CLAUDE.md §8.6
- The event card closes the page
- Status reflects the organizer's latest review (on load / refresh)
- QR code is rendered client-side from the attendee's token — no static image
- Mobile-responsive (primary access is mobile)

> Note: `checked_in` is an internal status reserved for Phase 2 check-in; the attendee-facing page treats checked-in as the Approved view.

**Status:** ✅ Done — accepted 2026-07-07. Includes admin-side status links; status RPC granted to both `anon` and `authenticated` (migration `20260707000000_grant_status_rpc_to_authenticated.sql` — see decision log: per-role grant lesson).

---

### RSVP-6 — On-Site Manual Check-in (Organizer)

> **As an** Organizer, **I want to** mark approved attendees as checked-in on-site, **so that** I can verify attendance quickly.

**Status:** ↪ **Moved to Phase 2** (PM decision 2026-07-07). Rationale: the demo's goal is one core flow shipped end-to-end at 100%; check-in is not required for the end-to-end story (register → review → status/QR). The QR already encodes the token status URL, so the future check-in flow (manual or scanner) plugs in without backend changes. AC preserved in §8 backlog for Phase 2 pickup.

---

### RSVP-7 — Email Notifications (Attendee) *(realigned to Jira in v0.5)*

> **As an** Attendee, **I want to** be emailed when my registration is approved or rejected, **so that** I learn the outcome without repeatedly re-opening my status page.

> **Note on this key:** v0.4 borrowed `RSVP-7` for a story-landing story. On the board `RSVP-7` is
> email notifications and always was; the landing is a Task (RSVP-14), not a user story. Jira is
> canonical for keys and this document follows it.

**Acceptance Criteria** *(⚠️ drafted from the locked trade-offs below — reconcile against the Jira ticket before build)*
- A notification email is sent on a **real status transition** (`pending → approved | rejected`), triggered from the existing write path (the `updateRegistrationsStatus` Server Action). The RSVP-4 idempotency rule governs sending too: a same-status no-op sends nothing
- Email content: event name, the decision, and the attendee's `/status/{token}` link
- **Send state is recorded as a nullable timestamp** on `registrations` (see §5) — the `status` enum is **not** extended, and the RSVP-4 dashboard change stays minimal
- A send failure is **logged server-side only**; the status update still commits. The attendee-facing status page remains the source of truth for the decision
- Reversing a decision (approve → reject or back) is a real transition and therefore sends again
- Transport carries forward the pre-existing assessment: **Gmail SMTP preferred over Resend** (see `docs/decision-log.md`)
- Single-event scope (see trade-off (a))
- **Event information source:** how `events` and `lib/event.ts` divide responsibility is tracked as OQ-12 (§7)

**Trade-offs (locked by PM)**
```
(a) Single-event scope. The schema itself supports multiple events
    (the events table plus the registrations.event_id FK), but the UI
    and this release deliberately cover one event only.
    A multi-event management interface is Phase 2.

(b) No per-record resend. A failed send is logged only; the resend
    capability is Phase 1.5.

(c) No status enum extension. Send state is expressed as a nullable
    timestamp, trading richer state for the smallest possible migration
    and the smallest possible change to the RSVP-4 dashboard.
```

**Out of scope (this story):** per-record resend → Phase 1.5 (trade-off b) · SMS → Phase 2 · send-status column surfaced in the dashboard UI → Phase 2 · multi-event templating → Phase 2 (trade-off a) · registration-received (pre-decision) confirmation email

**Status:** 📋 To Do.

---

### Non-story tracks

The visibility layer (§1) is not a user story. It changes nothing about what the product does for an
organizer or an attendee, so it carries no `RSVP-n` story key — the two items below are Tasks.

> **Key discipline.** `RSVP-7`, `RSVP-8`, and `RSVP-9` are email notifications, automated filter
> rules, and calendar integration respectively. Earlier revisions of this document borrowed those
> keys for visibility work; that is corrected here. Jira is canonical.

#### Read-only admin demo — no ticket

> One-click read-only access to the admin dashboard with seeded data, so a first-time visitor can
> see the review workflow without requesting credentials.

**Acceptance Criteria**
- "Enter Admin Demo" on the landing signs in a dedicated demo user via a Server Action (credentials live only in server-side env) and lands on `/admin/registrations`
- Demo user sees the seeded dataset (4 rows: 2 pending / 1 approved / 1 rejected) and all filters
- Writes are denied **at the RLS layer** for the demo user (restrictive carve-out from the blanket `authenticated` UPDATE policy) — verified by a direct SQL/API write attempt, not only via UI
- Demo session shows a banner: `Demo mode (read-only) — batch actions disabled. Seeded demo data.`; the batch action bar is disabled, not hidden
- Real admin account behavior is unchanged
- Demo credentials never enter the client bundle or the repo

**Out of scope:** interactive writes plus data reset (Phase 2 sandbox) · a separate demo dataset (reuses `supabase/seed.sql`)

**Status:** ✅ Shipped 2026-07-14. `signInAsDemo` Server Action (`app/admin/login/actions.ts`), demo banner and disabled batch bar (`app/admin/registrations/page.tsx`), restrictive RLS carve-out (migration `20260711000000_rsvp8_demo_admin_readonly.sql`).

#### Root landing — RSVP-14 (Task)

> A landing at `/` covering the problem, the core flow, and the decisions behind it, replacing the
> previous redirect to `/register`.

**Acceptance Criteria**
- `/` renders, with no login: the problem framing, the core flow paired with product screenshots and the reasoning behind each step, the repository link, and the brand rationale
- Primary CTA enters `/register`; a secondary CTA enters the read-only admin demo
- Responsive at 390 / 768 / 1280 with no horizontal overflow
- Entry motion is gated on `prefers-reduced-motion: no-preference`

**Status:** ✅ Shipped 2026-08-04.

---

## 5. Technical Notes

- **Frontend:** Next.js 16 (App Router), React 19, TypeScript, Tailwind v4 (CSS-first, no `tailwind.config.ts`), shadcn/ui
- **Backend / DB:** Supabase (Postgres + Auth + RLS)
- **QR:** `qrcode.react` (client-side generation)
- **Hosting:** Netlify (git-linked continuous deploy)

### Data Model (as-built, v0.4)
```
events
  id                bigint  PK (identity)
  name              text
  created_at        timestamptz

registrations
  id                bigint  PK (identity)
  event_id          bigint  FK → events.id
  name              text          -- v0.3 doc said full_name; as-built column is `name`
  email             text
  phone             text
  company           text  NULL    -- optional
  status            text          -- pending | approved | rejected (checked_in reserved for Phase 2)
  token             text  UNIQUE  -- nanoid
  remark            text  NULL    -- organizer-side note (read-only in UI; inline edit → Phase 2)
  created_at        timestamptz
  status_updated_at timestamptz NULL  -- written only on real status transitions (app-level)
  notified_at       timestamptz NULL  -- RSVP-7 (planned): last successful decision email.
                                      -- NULL = never sent OR last send failed. Send state is
                                      -- carried by this nullable timestamp instead of new
                                      -- status values — see RSVP-7 trade-off (c)

  UNIQUE (event_id, email)
```
> `notified_at` is **specified, not yet built** — it lands with RSVP-7. Column name is provisional
> until the migration is authored.

Status transitions (live): `pending → approved | rejected` (reversible).
Phase 2 adds: `approved → checked_in` + `checked_in_at` column.

### Security Model
- **Public pages** (`/register`, `/status/{token}`) use the **anon** client under RLS:
  insert-only on `registrations`; reads are token-scoped via a `SECURITY DEFINER` RPC with fixed `search_path`. Direct anon `SELECT` on `registrations` is revoked.
- **Admin pages** (`/admin/*`) are gated by a Server Component check of the **Supabase session server-side**; RLS (authenticated-role SELECT/UPDATE policies **plus table-level GRANT** — both are required) is the enforcement layer at the DB boundary.
- Authorization is kept **out of `proxy.ts`** per Next.js 16 guidance (proxy handles the login redirect UX only; RLS is the enforcement boundary).
- **Grants are per-role:** the status RPC is granted to both `anon` and `authenticated` (2026-07-07 lesson: a logged-in admin opening a status page runs as `authenticated`, not `anon`).
- **Demo user:** the read-only demo account is an `authenticated` user whose UPDATE/DELETE are denied by a restrictive RLS carve-out; read-only is enforced at the DB boundary, with the UI disabled state as presentation only.

---

## 6. Milestones

| Milestone | Scope | Outcome |
|-----------|-------|---------|
| M0 — Discovery | PRD, user flow, Jira backlog, environment, first push | ✅ Closed 2026-05-08 |
| M1 — Build | RSVP-3 and RSVP-4 started | ⚠️ Closed unfinished at 0 of 4 stories, 2026-05-20 |
| M2 — Recovery | RSVP-3 ✅ (6/3, RLS hardened) · RSVP-4 ✅ (6/11) · RSVP-5 ✅ (7/7) · RSVP-6 ↪ Phase 2 (7/7) | ✅ Closed 2026-07-07 |
| M3 — Ship | Netlify production deploy, public repository, README | ✅ Closed 2026-07-10 (`r-khiong-rsvp.netlify.app`) |
| M4 — Visibility | Read-only admin demo ✅ (7/14) · root landing ✅ (8/4, RSVP-14) · docs in repo ✅ · brand system ✅ | 🔄 Admin console rebuild (RSVP-16) and artifact-chain alignment (RSVP-15) remain |
| M5 — Notifications | RSVP-7 email notifications | Not scheduled |

> **M1 closed unfinished on purpose.** A pre-scheduled trip (5/23–5/31) interrupted it. Retroactively
> extending the sprint dates would have distorted velocity and stripped the retrospective of its
> value, so it was closed as-is and the work carried into M2 as an explicitly labelled recovery.

---

## 7. Open Questions

| # | Question | Status |
|---|----------|--------|
| OQ-1 | Custom (organizer-defined) form fields? | Deferred to Phase 3 |
| OQ-2 | Organizer authentication method? | ✅ Resolved — Supabase Auth (single admin MVP) |
| OQ-3 | Dedicated QR scan page vs visual check? | Scanner → Phase 2 (with RSVP-6) |
| OQ-4 | Multi-language support? | ✅ Resolved — out of Phase 1; i18n → Phase 3 |
| OQ-5 | Single vs multi-event? | ✅ Resolved — multi-event schema, single event seeded, multi-event UI deferred |
| OQ-6 | Keyword search in dashboard? | Deferred to Phase 2 (status filter only for MVP) |
| OQ-7 | CSV export? | Phase 2 |
| OQ-8 | Inline Remark editing in dashboard? | Phase 2 (MVP shows Remark read-only) |
| OQ-9 *(v0.4)* | Landing page language? | ✅ Resolved — Chinese narrative copy with English UI terms; the product UI itself is English throughout |
| OQ-10 *(v0.4)* | Where do product docs live? | ✅ Resolved 2026-07-10 — in-repo `docs/` (git history = version trail); Notion keeps private material only |
| OQ-11 *(v0.4)* | Read-only demo vs interactive sandbox? | ✅ Resolved 2026-07-10 — read-only for Phase 1; a sandbox with data reset stays in the Phase 2 backlog |
| OQ-12 *(v0.6)* | Event information source — how `events` and `lib/event.ts` divide responsibility | Open — resolves with RSVP-7, which is the first story to read event metadata outside `/register` |

---

## 8. Phase 1.5 / Phase 2+ Backlog

### Phase 1.5 *(added in v0.5 — follows directly from RSVP-7)*

- Per-record notification resend (operator-triggered retry for a failed send). RSVP-7 ships with
  log-only failure handling per trade-off (b); `notified_at` already carries the state this needs

### Phase 2+

- On-site check-in (RSVP-6 scope: manual check-in + `checked_in`/`checked_in_at` + visually distinct rows; then camera QR scanner — both reuse the token status URL)
- Interactive demo sandbox (demo user writes + data reset + rate limit)
- SMS notification on status change *(email portion promoted to Phase 1 as RSVP-7 in v0.5)*
- Send-status column surfaced in the admin dashboard (RSVP-7 writes `notified_at` but does not display it)
- Free-text / keyword search + pagination (50/page) in admin dashboard
- Automated TA filtering rules
- Inline Remark editing
- CSV export
- Calendar (.ics) integration
- Multi-event organizer UI
- Custom registration form fields
- Analytics (registration / approval rates; story-page funnel)

---

## 9. Changelog

| Version | Date | Changes |
|---------|------|---------|
| v0.1 | 2026-04-16 | Initial draft. 5-field form incl. Business Card upload; 4 status states; QR scan as stretch goal |
| v0.2 | 2026-05-07 | Supabase Auth added to MVP; scan page brought into MVP; Jira board + AC built |
| v0.3 | 2026-06-06 | Dashboard columns realigned to built schema; Business Card upload removed; organizer auth resolved to Supabase Auth; on-site check-in confirmed manual (scanner → Phase 1.5); status filter kept, free-text search → Phase 2; multi-event clarified (schema-ready, single-event UI); idempotent / reversible batch rule and `select-all = current page` documented |
| **v0.4** | **2026-07-10** | RSVP-4/5 marked **Done** and their AC realigned to as-built: the **batch-only pivot (2026-06-09)** documented — per-row buttons removed; `registrations.name`, not `full_name`; **no pagination in MVP** (→ Phase 2). RSVP-6 **moved to Phase 2** (2026-07-07). Added the first-time-visitor persona, **G5**, and the visibility layer. Security model extended with the per-role grant lesson and the demo-user restrictive carve-out. Product docs moved into the repo; OQ-9/10/11 resolved |
| **v0.5** | **2026-07-28** | **RSVP-7 realigned to Jira as Email Notifications**, superseding the v0.4 use of that key for the root landing — Jira is canonical for keys and this PRD follows it. Three trade-offs locked by the PM: single-event scope; no per-record resend, failures log-only (→ Phase 1.5); no `status` enum extension, send state carried by a nullable timestamp. Email removed from §2 Non-Goals and from the §8 backlog (SMS stays deferred). Added **G6**, **M5 — Notifications**, and `registrations.notified_at` to the §5 data model |
| **v0.6** | **2026-08-27** | **No scope change.** Milestone table restated against what actually shipped: the read-only admin demo and the root landing are recorded as Tasks rather than user stories, correcting the earlier borrowing of the RSVP-7/8 keys. The root landing is marked shipped (2026-08-04) and tracked as RSVP-14. Seed dataset corrected to 4 rows. OQ-12 opened for the event-information source |
| **v0.7** | **2026-09-02** | **No scope change.** RSVP-5 AC realigned to the as-built v9 status page (three-step timeline; the page it replaced shipped 2026-07-31, before the docs-ship-with-code rule of 2026-08-04). G2's success criterion rewritten from an unverifiable operator-speed target to the batch action's structural property. M4's two open items named by key (RSVP-16, RSVP-15). "(Phase 1 MVP)" dropped from the title — the document already carries M5, G6, and the Phase 1.5 / 2+ backlog |

---

## 10. Appendix — Paste-ready Jira AC

> Copy the block under each key into the Jira ticket's Acceptance Criteria field.
> RSVP-3 block unchanged from v0.3 (shipped as specced). RSVP-4 updated to as-built. RSVP-5 realigned to as-built in v0.7 (§4); its Jira ticket is closed and the AC accepted there is not rewritten. RSVP-6 parked in Phase 2 backlog.
> RSVP-7 rewritten in v0.5 for the Email Notifications realignment — it is a **draft**, not yet reconciled with the Jira ticket.

**RSVP-4 — Review & Batch Approval (as-built)**
```
* Admin access via Supabase Auth (single admin for MVP; SSO/roles → Phase 2)
* Dashboard columns: Select | Name | Email | Phone | Company | Status | Remark (read-only)
* Batch-only actions: multi-select + "Approve/Reject Selected" with confirmation dialog + toast
  (no per-row Approve/Reject; single row selected = single-row operation, same path)
* Select All = currently rendered page (single-page table in MVP; pagination → Phase 2)
* Status filter: Pending / Approved / Rejected / All (default All)
* Default sort: submission time, newest first
* Idempotent: only rows that actually change status are updated; same-status = no-op
* Approve/Reject reversible; status_updated_at written only on real transition (app-level, in Server Action)
* Status changes auto-saved on confirm; no manual Save button

Out of Scope:
* Full authentication (SSO, roles) → Phase 2
* Free-text search / pagination → Phase 2
* Inline Remark editing → Phase 2
* Export to CSV → Phase 2
* Concurrent editing conflict resolution → Phase 2
```

**RSVP-7 — Email Notifications** *(draft — reconcile against the Jira ticket before build)*
```
* Notification email sent on a REAL status transition (pending → approved | rejected),
  triggered from the existing updateRegistrationsStatus Server Action
* RSVP-4 idempotency governs sending: same-status no-op sends nothing.
  A reversal (approve → reject or back) is a real transition and sends again
* Email content: event name, decision, attendee's /status/{token} link
* Send state = nullable timestamp on registrations (notified_at, provisional name).
  status enum NOT extended; RSVP-4 dashboard change stays minimal
* Send failure: logged server-side only; the status update still commits
* Transport: Gmail SMTP (preferred over Resend — see docs/decision-log.md)
* Single-event scope
* Event information source: see OQ-12 (§7)

Out of Scope:
* Per-record resend → Phase 1.5
* SMS → Phase 2
* Send-status column surfaced in dashboard UI → Phase 2
* Multi-event templating → Phase 2
* Registration-received (pre-decision) confirmation email
```

**Read-only admin demo — Task, no ticket**
```
* Landing CTA signs in dedicated demo user via Server Action (creds in server env only)
* Lands on /admin/registrations with seeded data (4 rows, three statuses) + filters
* Demo user writes denied at RLS layer (restrictive carve-out on authenticated UPDATE);
  verified by direct SQL/API write attempt, not only UI
* Banner: "Demo mode (read-only) — batch actions disabled. Seeded demo data."
* Batch action bar disabled (not hidden); real admin behavior unchanged
* Demo credentials never in client bundle or repo

Out of Scope:
* Interactive writes + data reset (Phase 2 sandbox)
* Separate demo dataset (reuses supabase/seed.sql)
```
