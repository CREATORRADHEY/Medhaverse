# 03 — Workflows, State Machines & Exception Handling: MedhaVerse

## 1. End-to-End Pilot Exchange Journey

The primary three-role operational loop follows this strict sequence:

```mermaid
flowchart LR
  A["Producer / Site Operator: 4-step Lot Draft"] --> B["Submit for Review"]
  B --> C["Reviewer: Classification & Lot Check"]
  C -->|needs_changes| A
  C -->|published| D["Buyer: Discover & Send Inquiry"]
  D --> E["Producer: Accept Inquiry (Atomic Reserve)"]
  E --> F["Order: Documentation Gate (pending_checks)"]
  F -->|"Reviewer: Demo Check (or Live Verified Docs)"| G["Order: ready_for_pickup"]
  G -->|"Producer / Operator: Record Pickup (Full or Partial)"| H["Order: in_transit"]
  H -->|"Producer / Operator: Record Delivery"| I["Order: delivered"]
  I -->|"Buyer: Accept Delivery"| J["Order: closed + Ledger accepted"]
  I -->|"Buyer: Raise Dispute"| K["Order: disputed -> Reviewer Resolution"]
```

---

## 2. Explicit Entity State Machines

### 2.1 Organisation Verification Lifecycle
- **States**: `unverified`, `pending`, `needs_changes`, `verified`, `suspended`
- **Transitions**:
  - `unverified` → `pending` (Owner submits for internal marketplace review)
  - `pending` → `verified` | `needs_changes` | `suspended` (Reviewer with reason)
  - `needs_changes` → `pending` (Owner resubmits) | `verified` | `suspended` (Reviewer)
  - `verified` → `suspended` | `needs_changes` (Reviewer)
  - `suspended` → `pending` | `verified` (Reviewer)
- **Guards**:
  - Internal `verified` status must never be labelled as government accreditation.
  - Only `verified` organisations can submit lots for publication or initiate inquiries/orders.
  - `suspended` organisations are blocked from all trading mutations (`403 ORG_SUSPENDED`).

### 2.2 Material Lot Lifecycle
- **States**: `draft`, `submitted`, `needs_changes`, `published`, `reserved`, `closed`, `cancelled`
- **Transitions**:
  - `draft` → `submitted` (Seller submits; requires verified non-suspended org & assigned site) | `cancelled`
  - `submitted` → `published` (Reviewer with reason; clears `requires_classification_review`; emits `listed` in ledger once per lot) | `needs_changes` (Reviewer with reason) | `cancelled`
  - `needs_changes` → `submitted` (Seller edits & resubmits) | `cancelled`
  - `published` → `reserved` (Automatic when atomic order allocation reduces `available_kg` to `0`) | `cancelled` (Only if no active non-cancelled orders exist)
  - `reserved` → `published` (Automatic if a pre-pickup order is `cancelled` and restores `available_kg > 0`) | `closed`
- **Guards**:
  - Invalid category slug → rejected (`400 INVALID_CATEGORY`).
  - Controlled `'unknown'` or specialist categories (`hdpe-packaging`, `ldpe-film`, `pet-flakes`) → `requires_classification_review = true`.

### 2.3 Buyer Inquiry Lifecycle
- **States**: `pending`, `accepted`, `declined`, `cancelled`
- **Transitions**:
  - Created in `pending` (`quantity_kg >= lot.min_quantity_kg` and `<= lot.available_kg`; no duplicate `pending` inquiry from same buyer on same lot).
  - `pending` → `accepted` (Seller accepts inside DB transaction, atomically deducting `available_kg` and creating an `order`).
  - `pending` → `declined` (Seller declines with reason, or automatic when lot is cancelled).
  - `pending` → `cancelled` (Buyer withdraws inquiry).

### 2.4 Order & Physical Handoff Lifecycle
- **States**: `pending_checks`, `ready_for_pickup`, `in_transit`, `delivered`, `closed`, `disputed`, `cancelled`
- **Transitions & Role Guards**:

| Event | From | To | Permitted Actor | Gate / Side Effect |
| :--- | :--- | :--- | :--- | :--- |
| `checks_approved` | `pending_checks` | `ready_for_pickup` | Reviewer | Blocked if expired evidence or unresolved classification (`422`); blocked outside demo (`501`) until live checklist configured |
| `picked_up` | `ready_for_pickup` | `in_transit` | Seller (`owner` / assigned `operator`) | Requires `checks_status` approved and non-expired evidence; supports partial pickup weight `<= quantity_kg`; creates `handoffs` (`pickup`) + ledger `picked_up` |
| `delivered` | `in_transit` | `delivered` | Seller (`owner` / assigned `operator`) | Creates `handoffs` (`delivery`) + ledger `delivered` (explicitly notes pickup/delivery ≠ recycling) |
| `accepted` | `delivered` | `closed` | Buyer (`buyer` / `owner`) | Records `accepted_kg` + ledger `accepted` |
| `disputed` | `in_transit`, `delivered` | `disputed` | Buyer (`buyer` / `owner`) | Creates `disputes` record with `reason_code`, optional `claimed_weight_kg`, and description |
| `dispute_resolved_accepted` | `disputed` | `closed` | Reviewer | Marks dispute `resolved_accepted`, records ledger `accepted` for resolved weight |
| `dispute_resolved_cancelled` | `disputed` | `cancelled` | Reviewer | Marks dispute `resolved_cancelled`, records ledger `rejected` |
| `cancelled` | `pending_checks`, `ready_for_pickup` | `cancelled` | Seller or Buyer | Atomically restores `order.quantity_kg` back to `lots.available_kg` (and `reserved` → `published`); never double-counts ledger |

---

## 3. Site Material Ledger Workflow

- Every site tracks stream-specific events separately across 9 event types:
  1. `generated_estimated` (self-reported / estimated at site)
  2. `generated_measured` (scale / weighbridge measured at site)
  3. `listed` (recorded once when lot is first published)
  4. `allocated` (recorded when inquiry is accepted)
  5. `picked_up` (actual pickup weight from handoff)
  6. `delivered` (actual delivery weight from handoff)
  7. `accepted` (buyer accepted weight)
  8. `rejected` (disputed & rejected weight)
  9. `processed_confirmed` (requires a verified, non-expired `evidence_id` belonging to the org)
- **Anti-Double-Counting Rules**:
  - Editing or resubmitting a lot (`needs_changes` → `submitted` → `published`) checks for an existing `listed` event on `lot_id` so the lot quantity is never counted twice.
  - Cancelling an order before pickup restores `available_kg` on the lot without inflating generation or accepted totals.

---

## 4. EPR Applicability Intake Workflow

1. **Intake (`POST /v1/epr/assessments`)**:
   - Captures `legalRole`, `wasteStream`, optional `categorySlug`, `financialYear` (`20XX-XX`), optional `registrationReference`, and `supportingNotes`.
   - Initial status is restricted to `needs_expert_review` or `possibly_applicable` — never `confirmed_applicable`.
   - Scrap weights from lots or ledger **never** auto-generate EPR targets or applicability.
2. **Specialist Review (`POST /v1/epr/assessments/:id/review`)**:
   - Restricted to `platform_reviewers`.
   - Setting `confirmed_applicable` requires a non-empty statutory `ruleSource` (`>= 6` chars) and `reviewNotes` (`>= 8` chars), persisting `reviewer_id` and `reviewed_at`.

---

## 5. Exception Matrix

| Exception | Detection & Server Behavior | Client / UX Handling |
| :--- | :--- | :--- |
| **Invalid category** | `400 INVALID_CATEGORY` | Controlled category chip picker; error banner explains valid choices or `'unknown'` |
| **Insufficient / over-booked quantity** | `400 INSUFFICIENT_QUANTITY` on inquiry; `409` inside atomic reservation | Shows exact remaining `availableKg` and `minQuantityKg` |
| **Suspended / unverified org** | `403 ORG_SUSPENDED` / `403 ORG_NOT_VERIFIED` | Banner shows org status and blocks submission/inquiry actions cleanly |
| **Missing permission / unassigned site** | `403 FORBIDDEN` / `403 SITE_ACCESS_DENIED` | Unassigned sites disabled/labelled in 4-step form; explicit role guidance shown |
| **Expired evidence** | `422 EVIDENCE_EXPIRED` on `checks_approved` / `picked_up` | Flags expired document badge; blocks gate until replaced/resolved |
| **Duplicate submission / double click** | `Idempotency-Key` replay returns original result; `409 IDEMPOTENCY_CONFLICT` on payload mismatch; `409 DUPLICATE_INQUIRY` | Client attaches unique `Idempotency-Key` per consequential action & disables busy buttons |
| **Network failure / offline draft** | Client catches fetch failure cleanly | 4-step capture saves local device draft (`AsyncStorage`) marked *"not submitted to server"* |
| **Partial pickup / disputed weight** | `handoffs` records actual weight `<= quantity_kg`; `disputes` records `claimed_weight_kg` | Inline handoff/dispute forms show reserved vs picked-up vs delivered vs accepted weights |
| **Failed / invalid file upload** | `400 INVALID_UPLOAD` on disallowed MIME or `> 10 MB`; `501 STORAGE_NOT_CONFIGURED` in prod without bucket | Clear MIME/size validation notice before and after submission |
