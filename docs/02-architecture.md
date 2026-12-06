# 02 — System & Security Architecture: MedhaVerse

## 1. Architectural Principles

1. **Fail-Closed by Default**: Missing rules, unverified organisations, expired evidence, unknown material classifications, or unconfigured production secrets block progression (`401`/`403`/`422`/`501`) rather than silently succeeding.
2. **Server-Authoritative State & Policy**: The backend owns all state machines, quantity arithmetic, unit normalisation (`kg`), permission checks, and permitted-next-action derivation. The UI renders server-permitted actions rather than guessing transitions.
3. **Strict Tenant & Trust Boundaries**: Organisation members can only read/write within their active organisation (and assigned sites for `operator`). Platform reviewers operate in an isolated `platform_reviewers` trust boundary.
4. **Append-Only Provenance**: Ledger events, lot events, order events, reviews, and audit trails are append-only; corrections are recorded as explicit compensating or resolution events rather than silent overwrites.
5. **Single Modular Monolith**: One universal Expo application (`apps/app`) and one modular Fastify TypeScript API (`apps/api`) backed by PostgreSQL SQL (`pg-mem` in local demo mode, PostgreSQL in staging/production).

---

## 2. High-Level Component Topology

```text
+-------------------------------------------------------------------+
|  Universal Client (apps/app — Expo SDK 58 / React Native / Web)   |
|  - Expo Router (Desktop Top Nav + Mobile Safe-Area Bottom Tabs)   |
|  - Local Offline Lot Drafts (AsyncStorage, clearly unsubmitted)   |
|  - Typed API Client (Idempotency-Key, Org Context, Error Shaping) |
+---------------------------------+---------------------------------+
                                  | HTTPS / JSON (REST v1)
                                  v
+-------------------------------------------------------------------+
|  API Gateway & Fastify Server (apps/api — TypeScript + Zod)       |
|  - Request ID Hook (x-request-id) & Uniform Error Envelope        |
|  - Auth Layer: Demo Header (DEMO_MODE=true only) OR Supabase JWKS |
|  - Policy Layer: Membership, Site Assignment, Org Status, Reviewer|
|  - Domain Modules: Orgs, Sites, Lots, Evidence, Inquiries, Orders,|
|                    Review, Ledger, EPR, Idempotency, StateMachine |
+---------------------------------+---------------------------------+
                                  | SQL (Transactions & Row Locks)
                                  v
+-------------------------------------------------------------------+
|  Data & Infrastructure Layer                                      |
|  - PostgreSQL (pg-mem in local pilot; managed Postgres in prod)   |
|  - Outbox Table (event queue for async notifications/webhooks)    |
|  - Private Object Storage (Phase 2: S3/Supabase Storage signed)   |
+-------------------------------------------------------------------+
```

---

## 3. Repository & Code Organisation

```text
Medhaverse/
  apps/
    app/                        # Expo Router universal frontend (Web, iOS, Android)
      src/
        app/                    # Route screens & _layout.tsx only
        components/             # Shared UI primitives & MaterialOrbit graphic
        features/               # Feature-specific UI subcomponents (optional split)
        lib/                    # API client, session context, offline drafts, error mapper
        theme/                  # Color, typography, spacing, and semantic status tokens
    api/                        # Fastify TypeScript backend
      src/
        auth/                   # Identity verification & server-side permission policies
        db/                     # SQL schema, migrations, seed data, pool factory
        modules/                # Organisations, sites, lots, evidence, exchanges,
                                # review, ledger, EPR, state-machines, units, idempotency
        app.ts                  # Fastify instance & route registration
        server.ts               # Environment & production safety entrypoint
      test/                     # Automated workflow, isolation, concurrency & exception tests
  docs/                         # Product, architecture, workflow, UI/UX & API specs
```

---

## 4. Identity, Authentication & Access Control

### 4.1 Authentication Modes
- **Local Pilot (`DEMO_MODE=true`, `NODE_ENV !== 'production'`)**:
  - Client passes `x-demo-actor` (`producer | operator | buyer | compliance | reviewer`).
  - Server resolves `demo-<role>` against seeded pilot users.
- **Production (`NODE_ENV=production`)**:
  - `server.ts` **throws on startup** if `DEMO_MODE=true`.
  - `authenticate()` ignores `x-demo-actor` completely and verifies `Authorization: Bearer <jwt>` against `SUPABASE_URL/auth/v1/.well-known/jwks.json` using `jose` (`issuer`, `audience: 'authenticated'`, `sub`).

### 4.2 Server-Side Authorization Hierarchy
Every protected endpoint executes up to four deterministic checks:
1. **Identity (`authenticate`)**: Valid actor ID.
2. **Membership (`requireMembership`)**: Active row in `memberships(actor_id, organisation_id)` matching allowed role(s).
3. **Organisation Standing (`requireOrgNotSuspended`)**:
   - `suspended` blocks all listing, inquiry, acceptance, and physical event actions (`403 ORG_SUSPENDED`).
   - `unverified`, `pending`, or `needs_changes` allows saving drafts/evidence/EPR intake, but blocks lot submission (`submit`), inquiry creation, and order acceptance (`403 ORG_NOT_VERIFIED`).
4. **Site Scope (`requireSiteAccess`)**:
   - Verifies `site_id` belongs to `organisation_id`.
   - If the member's role is `operator`, verifies `(actor_id, organisation_id, site_id)` exists in `site_assignments` (`403 SITE_ACCESS_DENIED`).

### 4.3 Reviewer Trust Boundary
- Platform reviewers are stored in `platform_reviewers(actor_id, active)`.
- Reviewers do not belong to trading tenant organisations in their reviewer capacity and cannot bypass production `501` gates when `DEMO_MODE=false` without configured live verification rules.

---

## 5. Multi-Tenancy, Privacy & Data Integrity

- **Zero Cross-Tenant Leakage**:
  - Public discovery (`GET /v1/lots`) exposes only `status = 'published'`, `available_kg > 0`, `organisations.status = 'verified'`, city/state cluster, material specification, and `evidenceCount` — never private evidence files, internal site street addresses, or personal contact details.
  - Unpublished lots (`draft`, `submitted`, `needs_changes`, `reserved`, `cancelled`), inquiries, orders, evidence metadata, site ledgers, and EPR assessments require matching tenant membership or reviewer clearance.
- **Atomic Concurrency & Optimistic Locking**:
  - Inquiry acceptance runs inside `BEGIN ... COMMIT` with `UPDATE lots SET available_kg = available_kg - $2 ... WHERE id = $1 AND status = 'published' AND available_kg >= $2`. Concurrent acceptances cannot over-allocate a lot.
  - Lot edits accept an optimistic `version` integer to reject stale concurrent writes (`409 STALE_VERSION`).
- **Idempotency Keys**:
  - Consequential `POST` mutations (`POST /v1/lots`, `POST /v1/lots/:id/inquiries`, `POST /v1/inquiries/:id/accept`, `POST /v1/orders/:id/events`) support `Idempotency-Key` stored in `idempotency_keys(idempotency_key, actor_id, route)` with a SHA-256 request body hash. Replays return the stored response; payload mismatches return `409 IDEMPOTENCY_CONFLICT`.
- **Unit Normalisation**:
  - Quantities preserve `submitted_quantity` and `submitted_unit` (`kg` | `tonnes`) while storing `numeric(14,2)` normalised `quantity_kg` server-side.

---

## 6. Production Safety Gates (Blocked Until Configured)

| Gate | Current Pilot Behavior | Required Production Prerequisite |
| :--- | :--- | :--- |
| **Auth & Secrets** | `DEMO_MODE=true` allows simulated roles; no secrets in Expo bundle | `DEMO_MODE=false`, `SUPABASE_URL`, `DATABASE_URL`, `WEB_ORIGIN` configured; no service-role keys in `apps/app` |
| **Database Persistence** | `pg-mem` resets on restart | Managed PostgreSQL with versioned SQL migrations, automated backups, and tested restore runbook |
| **Document Storage** | Validated file metadata only | `EVIDENCE_STORAGE_BUCKET` private bucket, signed short-lived upload/download URLs, MIME/magic-byte & AV checks |
| **Lot & Order Gates** | Demo reviewer may approve illustrative checks; non-demo returns `501` | Category-specific Indian regulatory checklists & qualified human specialist SOPs |
| **EPR Rules Engine** | Intake defaults to `needs_expert_review`; confirmation requires manual rule source | Expert-reviewed rule catalog per waste category (Plastic, E-Waste, Battery, Tyre, Used Oil) |
| **Operations** | Minimal logging, no rate limits | Structured logging, error alerting, API rate limiting, and outbox worker for notifications |
