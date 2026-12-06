# 01 — Product Requirements Document (PRD): MedhaVerse

## 1. Executive Summary & Mission

**MedhaVerse** is a Rajasthan-first B2B industrial surplus and waste-to-resource exchange. Its core purpose is operational: helping industrial generators list usable surplus or scrap streams, match with qualified buyers or recyclers, pass human classification and evidence checks, coordinate physical handoffs, and maintain an accurate site-specific material ledger.

A separate **EPR (Extended Producer Responsibility) intake workspace** helps organisations organise legal-entity roles, material categories, reporting periods, and supporting records for qualified human review. **The exchange is the central product** — MedhaVerse is not a compliance dashboard or an automated filing tool.

---

## 2. Pilot Scope vs. Production Marketplace

| Dimension | Interactive Pilot (Phase 1) | Production Marketplace (Phase 2+) |
| :--- | :--- | :--- |
| **Geography** | Rajasthan industrial cluster (e.g., Sitapura/VKI Jaipur, Bhiwadi, Jodhpur, Kota, Neemrana) | Multi-cluster industrial corridors |
| **Participants** | 1 Producer Owner / Site Operator, 1 Buyer/Recycler, 1 Compliance Manager, 1 Internal MedhaVerse Reviewer | Verified multi-organisation ecosystem + Transport Partners |
| **Identity** | Clearly labelled **Demo Role Switch** (`x-demo-actor`); never presented as real authentication | Verified Supabase Auth JWTs + server-resolved memberships & site assignments |
| **Data & Seed** | Resettable in-memory `pg-mem` with explicitly labelled synthetic data (e.g., 1,200 kg clean corrugated cardboard offcuts in Jaipur at ₹12/kg indicative) | Persistent PostgreSQL with migrations, backups, and restore drills |
| **Document Checks** | Validated file metadata only; illustrative demo check approval explicitly flagged | Private object storage, malware scanning, category-specific permit rules, human verification |

---

## 3. Non-Negotiable Regulatory Boundaries

MedhaVerse **must never** claim, imply, or automate the following in UI copy, API responses, or business logic:

1. **No universal EPR assumption**: Never claim every large Indian company has an EPR obligation. Applicability depends on legal-entity role, material category, statutory thresholds, and reporting period.
2. **Exchange ≠ EPR compliance**: Listing, reserving, or trading material on MedhaVerse never satisfies statutory EPR obligations.
3. **No official certificates**: MedhaVerse never issues official EPR certificates or submits official government filings; those remain strictly within applicable government portals.
4. **Pickup ≠ recycling**: Recording a pickup or delivery does not prove downstream recycling. Only an evidence-backed `processed_confirmed` event records confirmed processing.
5. **No implied government verification**: Uploaded permits, NOCs, or weighbridge slips in the platform have **not** been government-verified. Internal marketplace verification must never be described as government accreditation.
6. **No AI legal approvals**: No AI model may approve legal authorisations, classify unknown regulated waste, or determine EPR liability. Unknown material classifications must route to qualified human review.

---

## 4. Target Users, Roles & Trust Boundaries

A single user account may belong to multiple organisations. The backend always resolves active organisation, membership role, site assignments, and permissions server-side.

| Role | Scope & Core Responsibilities | Restrictions |
| :--- | :--- | :--- |
| **Producer Owner / Admin** | Manage own company, sites, team invites/assignments, material lots, inquiries, orders, and site ledger. | Cannot access other tenants' private drafts, documents, or ledgers; cannot self-approve publication or documentation gates. |
| **Site Operator** | Create/edit/submit lots, attach evidence, and record physical handoffs (`picked_up`, `delivered`) and site generation events. | Strictly restricted to **assigned sites** (`site_assignments`); blocked from unassigned company sites and org-wide admin actions. |
| **Buyer / Recycler Procurement** | Browse eligible published lots, submit inquiries, follow order timelines, accept or dispute deliveries. | Cannot view unpublished drafts, private seller files, or seller internal contacts during discovery. |
| **Compliance Manager** | Manage own company's EPR applicability intake and inspect reviewed site ledger records. | Cannot create/publish trade lots or execute physical order handoffs. |
| **Transport Partner (Later Phase)** | Access only assigned shipments and required handoff/challan fields. | Zero access to commercial pricing, unrelated lots, or compliance workspaces. |
| **MedhaVerse Platform Reviewer** | Separate internal trust boundary: review org onboarding, lot classification/publication, order documentation gates, open disputes, and EPR specialist reviews. | Cannot act as a trading tenant; every decision requires actor ID, UTC timestamp, and written reason. |

---

## 5. Core Product Journeys & Functional Requirements

### Journey 1 — Onboarding Foundation
- Production sign-in readiness (Supabase Auth) + unmistakable Demo Role Switch during pilot.
- Create organisation, add industrial sites, invite team members with role and site assignments.
- Track organisation verification lifecycle: `unverified` → `pending` → `verified` / `needs_changes` / `suspended`.
- Enforce gating: `suspended` or non-verified organisations cannot publish lots or initiate trade inquiries.

### Journey 2 — Producer Listing (4-Step Capture)
- Capture: (1) Material title, controlled category, and process origin; (2) Quantity + submitted unit (`kg` or `tonnes`, normalised server-side to `kg`), measurement basis (`measured` vs `estimated`), minimum order quantity, condition/contamination, and indicative ₹/kg or `"Price on inquiry"`; (3) Supporting evidence metadata (type, MIME, size, expiry); (4) Generating site and availability window.
- Mobile/web supports saving **local offline drafts** clearly marked `"Saved locally — not submitted to server"`.
- Submit for human review (`draft` / `needs_changes` → `submitted`). Unknown or specialist categories trigger `requires_classification_review`.
- Only `published` lots with `available_kg > 0` from `verified` non-suspended organisations are discoverable.

### Journey 3 — Buyer Discovery & Inquiry
- Search and filter by material/keyword, category, location (city/state), condition, minimum/maximum quantity (`kg`), and availability, with pagination.
- Display deterministic **match reasons** (no AI fluff) and an informative empty/no-results state.
- Submit inquiry with requested quantity (`>= min_quantity_kg` and `<= available_kg`) and message.
- Protect tenant privacy: private files, internal site addresses, and sensitive contacts are hidden during browsing.

### Journey 4 — Allocation, Documentation Gate & Physical Order
- Producer accepts an inquiry inside an atomic DB transaction (`available_kg` decremented; lot moves to `reserved` when `available_kg === 0`, otherwise stays `published` for partial orders).
- Order enters `pending_checks` (documentation gate). Missing/expired evidence or unresolved material classification blocks pickup (`422`). In demo mode only, a reviewer can approve an illustrative demo check.
- Record `picked_up` (supports **partial pickup** weight, vehicle ref, challan ref), `delivered`, `accepted` (`closed`), or `disputed` (`weight_mismatch`, `quality_mismatch`, `documentation`, `other`), plus pre-pickup `cancelled` (restores `available_kg`).

### Journey 5 — Site-Specific Material Ledger
- Append-only, site-specific, stream-specific event ledger covering:
  `generated_estimated`, `generated_measured`, `listed`, `allocated`, `picked_up`, `delivered`, `accepted`, `rejected`, and `processed_confirmed`.
- Explain measurement basis (`measured` / `estimated` / `self_reported` / `evidenced`).
- Never double-count lot reposts, edits, or cancelled orders. `processed_confirmed` requires a verified non-expired supporting evidence reference.

### Journey 6 — Bounded EPR Applicability Intake
- Capture legal-entity role, product/material stream, reporting period (`YYYY-MM`), optional registration reference, and supporting notes/documents.
- Statuses: `possibly_applicable`, `needs_expert_review`, `confirmed_applicable`, `not_applicable`.
- `confirmed_applicable` is permitted **only** when a qualified reviewer records an explicit statutory `ruleSource`, reviewer ID, and timestamp. Never derive obligations from scrap weights.

### Journey 7 — Exceptions & Resilience
- Handle invalid categories, insufficient/over-allocated quantity, suspended/unverified companies, missing permissions/site assignments, expired evidence, duplicate submissions (idempotency keys + unique active inquiry guards), network failures, partial pickups, disputed weights, and invalid file uploads.

---

## 6. Success Criteria for Pilot Release

1. A founder can boot the API and Expo app locally and understand the product within seconds from the home screen (`"Surplus becomes supply."`).
2. The full three-role journey (Producer → Reviewer → Buyer → Producer → Reviewer → Producer → Buyer) completes cleanly end-to-end with zero console or layout errors on desktop and narrow mobile.
3. Tenant isolation, atomic concurrency, state-machine guards, and regulatory fail-closed boundaries pass automated regression tests.
4. No synthetic pilot entity, listing, verification, or metric is ever presented as live or government-accredited.
