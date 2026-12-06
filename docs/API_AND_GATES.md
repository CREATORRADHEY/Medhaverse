# MedhaVerse API Contracts, State Machines & Production Gates

## Pilot vs. Production Mode

- **Pilot (`DEMO_MODE=true`)**: Uses `pg-mem` seeded with clearly labelled synthetic Rajasthan pilot data (`Aravali Packaging Works (Demo)`, `Pink City Paper Recyclers (Demo)`, `Marwar Polymer Works (Demo)`, `sample-lot` 1,200 kg corrugated cardboard offcuts at Sitapura Unit, Jaipur at ₹12/kg indicative). Accepts `x-demo-actor` (`producer | operator | buyer | compliance | reviewer`). Data resets on API restart or `POST /v1/demo/reset`.
- **Production (`NODE_ENV=production`)**: Server refuses to boot if `DEMO_MODE=true`. `x-demo-actor` is ignored/rejected (`401`). Requires `DATABASE_URL`, `SUPABASE_URL` (JWKS JWT verification), and `WEB_ORIGIN`.

## Blocked Production Gates

Before enabling live transactions, the following remain intentionally gated (failing closed with `422` or `501`):

1. **Identity & Reviewer Provisioning**: Production Supabase Auth JWTs + explicit provisioning of `platform_reviewers` and verified `memberships` / `site_assignments`.
2. **Private Document Storage**: `EVIDENCE_STORAGE_BUCKET` + signed upload/download URLs with AV scanning and scoped tenant access (pilot stores validated metadata only).
3. **Live Lot Publication & Order Checks**: `POST /v1/lots/:id/review` (`published`) and `POST /v1/orders/:id/events` (`checks_approved`) return `501` outside demo mode until category-specific permit rules and human verification workflows are configured.
4. **Category-Specific Regulatory Rules & EPR**: Statutory rule tables reviewed by qualified specialists; `confirmed_applicable` requires explicit `ruleSource`, `reviewerId`, and `reviewedAt`.
5. **Operations**: Persistent PostgreSQL migrations, structured monitoring/alerts, rate limiting, and verified backup/restore drills.

## State Machines

- **Organisations**: `unverified` → `pending` → `verified` | `needs_changes` | `suspended`. Suspended or unverified organisations are blocked from submitting lots or creating inquiries.
- **Lots**: `draft` → `submitted` → `published` | `needs_changes` → `reserved` (when `available_kg === 0`) / `cancelled`. Unknown or specialist categories set `requires_classification_review = true`.
- **Inquiries**: `pending` → `accepted` (atomically reserves lot quantity in a DB transaction) | `declined` | `cancelled`.
- **Orders**: `pending_checks` → `ready_for_pickup` (blocked if evidence expired or classification unresolved) → `in_transit` (supports partial pickup weight) → `delivered` → `closed` | `disputed` (`dispute_resolved_accepted` | `dispute_resolved_cancelled`) | `cancelled` (before pickup; restores lot `available_kg`).
- **Material Ledger**: Append-only events (`generated_estimated`, `generated_measured`, `listed`, `allocated`, `picked_up`, `delivered`, `accepted`, `rejected`, `processed_confirmed`) with preserved submitted unit and server-normalised `kg`.
