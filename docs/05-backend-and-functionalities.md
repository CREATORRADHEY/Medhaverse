# 05 — Backend & Functionalities Specification: MedhaVerse

## 1. Cross-Cutting API Conventions

- **Runtime**: Node.js 22+, Fastify v5, TypeScript (strict), Zod v4 validation, `pg` + `pg-mem` (local pilot only).
- **Request Tracing**: Every request receives or propagates `x-request-id` (returned in both response headers and error payloads).
- **Uniform Error Payload**:
  ```json
  {
    "code": "INSUFFICIENT_QUANTITY",
    "message": "Requested quantity exceeds available lot quantity.",
    "requestId": "6f8a2b1c-...",
    "details": []
  }
  ```
- **Standard Codes**:
  - `BAD_INPUT` (`400`), `INVALID_CATEGORY` (`400`), `INVALID_UPLOAD` (`400`), `INSUFFICIENT_QUANTITY` (`400`/`409`)
  - `UNAUTHENTICATED` (`401`)
  - `FORBIDDEN` (`403`), `ORG_SUSPENDED` (`403`), `ORG_NOT_VERIFIED` (`403`), `SITE_ACCESS_DENIED` (`403`)
  - `NOT_FOUND` (`404`)
  - `CONFLICT` (`409`), `DUPLICATE_INQUIRY` (`409`), `STALE_VERSION` (`409`), `IDEMPOTENCY_CONFLICT` (`409`)
  - `GATE_BLOCKED` (`422`), `EVIDENCE_EXPIRED` (`422`), `EVIDENCE_REQUIRED` (`422`), `CLASSIFICATION_REVIEW_REQUIRED` (`422`)
  - `NOT_CONFIGURED` (`501`)
- **Pagination**: Collection endpoints accept `limit` (1–100) and `offset` (`>= 0`) and return `{ items, total, limit, offset, hasMore }`.
- **Units & Timestamps**: All timestamps are UTC ISO-8601. Currency is explicit (`currency: "INR"`). Quantities preserve `submittedQuantity` + `submittedUnit` (`kg` | `tonnes`) and normalise server-side to `quantityKg` (`quantityUnit: "kg"`, `numeric(14,2)`).

---

## 2. Database Data Model (21 Tables)

1. **Identity & Tenancy**: `users`, `organisations`, `memberships`, `site_assignments`, `platform_reviewers`, `sites`
2. **Catalog & Listings**: `material_categories`, `lots`, `lot_events`, `evidence_files`
3. **Exchanges & Physical Flow**: `inquiries`, `orders`, `order_events`, `handoffs`, `disputes`, `reviews`
4. **Compliance, Accounting & Reliability**: `ledger_events`, `epr_assessments`, `audit_events`, `outbox_events`, `idempotency_keys`

Every tenant-owned entity carries a foreign key to `organisations(id)`. Events (`lot_events`, `order_events`, `ledger_events`, `audit_events`) are strictly append-only.

---

## 3. REST Endpoint Functionalities

### 3.1 System & Pilot Controls
| Method & Path | Access | Functionality |
| :--- | :--- | :--- |
| `GET /health` | Public | Returns `{ ok, demo, timestamp }`. |
| `POST /v1/demo/reset` | Demo only (`403` when `demo: false`) | Clears and re-seeds synthetic Rajasthan pilot tables cleanly. |

### 3.2 Identity, Organisations, Sites & People
| Method & Path | Access | Functionality |
| :--- | :--- | :--- |
| `GET /v1/me` | Authenticated | Resolves `actorId`, `isReviewer`, active `organisations`, membership roles, and `assignedSiteIds`. |
| `POST /v1/organisations` | Authenticated | Creates org (`unverified` or `pending` if registration ref supplied) and assigns creator as `owner`. |
| `GET /v1/organisations/:id` | Org member or Reviewer | Returns org profile, verification status, sites, team members, and org evidence. |
| `POST /v1/organisations/:id/submit-verification` | `owner` | Moves `unverified`/`needs_changes` → `pending` for internal marketplace review. |
| `POST /v1/organisations/:id/invites` | `owner` (non-suspended) | Adds/invites user with role (`owner|operator|buyer|compliance|transport`) and `siteIds[]`. Enqueues outbox event. |
| `GET /v1/sites?organisationId=...` | Org member or Reviewer | Lists org sites with `assigned` flag for `operator` scoping. |
| `POST /v1/sites` | `owner` | Creates site (`name`, `city`, `state`, optional `industrialArea`). |

### 3.3 Categories, Lots & Evidence
| Method & Path | Access | Functionality |
| :--- | :--- | :--- |
| `GET /v1/categories` | Public | Lists controlled material categories (`requiresExpertReview`, `defaultEvidenceNote`). |
| `GET /v1/lots` | Authenticated | With `organisationId`: org lots. Without `organisationId`: buyer discovery (`status='published'`, `available_kg > 0`, verified seller orgs, deterministic `matchReasons`, zero private docs). Filters: `material`, `category`, `location`, `condition`, `availability`, `minQuantityKg`, `maxQuantityKg`, `limit`, `offset`. |
| `GET /v1/lots/:id` | Public if `published`; else Seller or Reviewer | Returns full lot spec, `permittedActions`, and (only for seller/reviewer) private `evidence` list, `industrialArea`, and `events`. |
| `POST /v1/lots` | `owner` / assigned `operator` (non-suspended) | Validates category, normalises quantity to `kg`, flags `requiresClassificationReview` for specialist/`unknown` streams, supports `Idempotency-Key`. |
| `PATCH /v1/lots/:id` | `owner` / assigned `operator` | Updates `draft` or `needs_changes` lot with optimistic `version` check. |
| `POST /v1/lots/:id/submit` | `owner` / assigned `operator` (verified org) | Moves `draft` / `needs_changes` → `submitted`. |
| `POST /v1/lots/:id/cancel` | `owner` / assigned `operator` | Cancels lot if no open orders exist; declines pending inquiries cleanly. |
| `GET /v1/evidence` | Org member or Reviewer | Scoped evidence metadata (`status` auto-evaluates `expired` when `expires_at <= now()`). |
| `POST /v1/evidence` | Org member | Validates MIME (`pdf`, `jpeg`, `png`, `webp`, `csv`) & `<= 10 MB`; blocks in prod unless `EVIDENCE_STORAGE_BUCKET` configured. |

### 3.4 Inquiries, Atomic Allocation & Orders
| Method & Path | Access | Functionality |
| :--- | :--- | :--- |
| `POST /v1/lots/:id/inquiries` | `buyer`/`owner` of verified org | Validates `minQuantityKg <= qty <= availableKg`, prevents self-inquiry & duplicate pending inquiries, supports `Idempotency-Key`. |
| `GET /v1/inquiries?organisationId=...` | Org member | Lists inquiries sent or received by the org. |
| `POST /v1/inquiries/:id/decline` | Seller `owner` / assigned `operator` | Moves `pending` → `declined` with reason. |
| `POST /v1/inquiries/:id/cancel` | Buyer `buyer` / `owner` | Moves `pending` → `cancelled`. |
| `POST /v1/inquiries/:id/accept` | Seller `owner` / assigned `operator` (both orgs verified) | Transactional atomic reservation: decrements `lots.available_kg`, transitions lot to `reserved` if `0`, marks inquiry `accepted`, creates order (`pending_checks`), logs `allocated` in ledger & outbox. Supports `Idempotency-Key`. |
| `GET /v1/orders?organisationId=...` | Org member | Lists org orders with `events`, `handoffs`, `disputes`, and server-computed `permittedActions`. |
| `GET /v1/orders/:id` | Seller, Buyer, or Reviewer | Returns detailed order timeline and permitted actions. |
| `POST /v1/orders/:id/events` | Role-guarded per transition | Executes `checks_approved`, `picked_up` (partial or full), `delivered`, `accepted`, `disputed`, `dispute_resolved_accepted`, `dispute_resolved_cancelled`, `cancelled`. Enforces evidence expiry & classification gates (`422`). |

### 3.5 Restricted Reviewer Queue
| Method & Path | Access | Functionality |
| :--- | :--- | :--- |
| `GET /v1/review/queue` | `platform_reviewers` | Returns submitted lots, pending order checks, unverified/pending orgs, open disputes, and pending EPR assessments. |
| `POST /v1/lots/:id/review` | `platform_reviewers` | Approves (`published`, blocked with `501` outside demo) or returns (`needs_changes`) with mandatory reason; writes `listed` ledger event once per lot. |
| `POST /v1/organisations/:id/review` | `platform_reviewers` | Updates org status (`verified|needs_changes|suspended|pending`) with reason. |
| `POST /v1/evidence/:id/review` | `platform_reviewers` | Marks evidence `verified`, `rejected`, or `expired` with reason. |

### 3.6 Site Material Ledger & Bounded EPR Intake
| Method & Path | Access | Functionality |
| :--- | :--- | :--- |
| `GET /v1/ledger` | Org member (site-scoped for `operator`) | Returns append-only events, per-event-type kg totals, and explicit self-reported vs evidenced disclaimers. |
| `POST /v1/ledger/events` | `owner`, assigned `operator`, `compliance` | Appends `generated_estimated`, `generated_measured`, or `processed_confirmed` (requires valid `evidenceId`). |
| `GET /v1/epr/assessments` | `owner`, `compliance`, Reviewer | Lists org EPR applicability intake records. |
| `POST /v1/epr/assessments` | `owner`, `compliance` | Saves `needs_expert_review` or `possibly_applicable` intake (never calculates from scrap weights). |
| `POST /v1/epr/assessments/:id/review` | `platform_reviewers` | Updates status; requires `ruleSource` (`>= 6` chars) + `reviewNotes` for `confirmed_applicable`. |

---

## 4. Verification & Test Suite Requirements

Every build must pass:
1. **End-to-End Pilot Flow**: Create → submit → publish → inquire → partial/full atomic reserve → demo checks → pickup → delivery → accept → ledger verification.
2. **Permission & Site Isolation**: `operator` allowed at assigned site and rejected (`403 SITE_ACCESS_DENIED`) at unassigned site; `compliance` blocked from lot/order trades; cross-tenant reads on drafts, evidence, inquiries, orders, ledger, and EPR return `403`.
3. **Org Standing & Production Gates**: `unverified` and `suspended` orgs blocked from trading (`403`); `DEMO_MODE=false` rejects `x-demo-actor` (`401`) and `/v1/demo/reset` (`403`) and live checks (`501`).
4. **Concurrency & Idempotency**: Simultaneous `Promise.all` inquiry acceptances cannot over-allocate a lot; `Idempotency-Key` replays return original payload and reject mismatched payloads (`409`).
5. **Exceptions & Bounded EPR**: Invalid categories (`400`), disallowed MIME (`400`), expired evidence (`422`), partial pickup + disputed weight + resolution, pre-pickup cancellation restoring `available_kg`, and EPR confirmation rejecting missing `ruleSource` (`400`).
