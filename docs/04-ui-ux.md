# 04 — UI/UX Design Specification: MedhaVerse

## 1. Brand & Aesthetic Direction

MedhaVerse targets industrial operators, procurement leads, compliance managers, and reviewers in Rajasthan who need clarity, speed, and trust — not visual clutter.

- **Aesthetic**: Refined, tactile, Apple-inspired editorial minimalism without copying Apple assets or implying affiliation.
- **Explicitly Rejected Patterns**:
  - Generic SaaS KPI dashboards with empty charts
  - Flat empty layouts with floating walls of text
  - Overlapping graphic labels on diagrams
  - Three equal generic feature cards
  - PowerPoint-style slide transitions or audio/sound effects
  - Fake partners, fabricated sustainability totals, fake testimonials, or dead CTAs

---

## 2. Color, Typography & Semantic Status Tokens

| Token | Value | Usage |
| :--- | :--- | :--- |
| `ivory` | `#FBFBFD` | Primary warm off-white page canvas |
| `white` | `#FFFFFF` | Elevated cards, inputs, header & tab surfaces |
| `soft` / `stone` | `#F5F5F7` / `#F1EEE9` | Secondary panels, demo bar, orbit backdrop |
| `ink` | `#1D1D1F` | Near-black primary typography & primary buttons |
| `muted` | `#6E6E73` | Secondary descriptions & metadata |
| `orange` | `#C12600` | Controlled vermilion-terracotta brand accent (`supply.`, eyebrows, active mobile tab, destructive/error text) |
| `pale` | `#FBEDE8` | Soft error/alert background |
| `line` / `lineStrong` | `#E5E5EA` / `#D2D2D7` | Hairline borders & input outlines |
| `ok` | `#1B5E3F` on `#E8F3ED` | `verified`, `published`, `closed`, `accepted`, `confirmed_applicable` |
| `warn` | `#8A4B08` on `#FDF3E3` | `pending`, `submitted`, `pending_checks`, `in_transit`, `needs_expert_review`, `Demo` |
| `bad` | `#C12600` on `#FBEDE8` | `needs_changes`, `disputed`, `suspended`, `expired`, `rejected` |
| `neutral` | `#48484A` on `#F2F2F7` | `draft`, `unverified`, `cancelled`, `declined`, `not_applicable` |

- **Typography**: Bold tight display headlines (`56px` hero title, `-2.8` tracking), crisp section headings (`29–33px`), readable body (`15–16px`, `22–24px` line height), and `en-IN` number formatting for weights and `₹/kg` prices.

---

## 3. Layout, Navigation & Responsive Strategy

### 3.1 Desktop Web (`width > 820px`)
- Max content container width: `1180px`, centered with `20px` horizontal padding.
- Sticky-style white top header with:
  - Brand wordmark (`MedhaVerse.`)
  - Primary links: `Explore`, `Materials`, `Exchanges`, `Ledger`, `EPR`, `Org`, `Trust`, plus `Review queue` when active role is `reviewer`
  - Secondary `Pilot & Sign-in` action and primary `List material` CTA (`>= 44px` height)
- Below header: Compact **Demo Simulation Strip** clearly labelled `"DEMO SIMULATION · Not production auth"` with API connection indicator, 5 role pills, and active organisation switcher when a user belongs to multiple organisations.

### 3.2 Native Mobile & Narrow Web (`width <= 820px`)
- Respects device safe areas (`SafeAreaProvider` + `useSafeAreaInsets`).
- Compact top header (`MedhaVerse.` + `List material`), horizontally scrollable demo role switcher, and a persistent **5-tab bottom bar** outside the `ScrollView`:
  1. **Home** (`/`)
  2. **Materials** (`/workspace` — also highlights `/create`, `/ledger`)
  3. **Discover** (`/market` — also highlights `/lot`)
  4. **Exchanges** (`/activity`)
  5. **Profile** (`/profile` — quick access to role switch, `/review`, `/epr`, `/organisation`, `/trust`)

---

## 4. Hero Visual & Motion Rules

- **Home Hero**:
  - Headline: `"Surplus becomes supply."` (with `"supply."` in `#C12600`).
  - Two working primary actions: `"Explore materials"` → `/market` and `"List material"` → `/create`.
  - **MaterialOrbit** component: Single circular layered tactile graphic with calm continuous rotation + gentle vertical float, `"Industrial surplus"` and `"Verified handoff"` badges anchored cleanly outside the inner sphere with zero text overlap, and an accessible `"Replay motion"` button.
  - Platform-aware driver (`useNativeDriver: Platform.OS !== 'web'`) to eliminate React Native Web console warnings.
  - Queries `AccessibilityInfo.isReduceMotionEnabled()` and disables ambient/spring loops when reduced motion is enabled.
  - Zero audio assets or slide-deck page transitions.

---

## 5. Screen Inventory & Required States

Every interactive screen implements explicit **loading**, **empty/first-use**, **error**, **permission-denied**, and **success** states, and guards all conditional JSX expressions with booleans (`!!value && ...`) to prevent React Native Web `"Unexpected text node"` errors.

| Route | Audience | Core Purpose |
| :--- | :--- | :--- |
| `/` | Public & Pilot | Value proposition, `MaterialOrbit`, 1 truthful illustrative Jaipur corrugated cardboard preview card (`1,200 kg`, `₹12/kg`), 4-step workflow strip, separate EPR workspace callout, pilot disclaimer. |
| `/market` | Public / Buyer | Multi-filter discovery (material, category, location, condition, min kg, availability), deterministic match reasons, pagination, zero private doc leakage. |
| `/lot` | Public / Tenant | Detailed spec, measurement basis, submitted vs kg, evidence summary (private files restricted to owner/reviewer), buyer inquiry form with unit selection. |
| `/create` | Producer / Operator | Nested 4-step capture (Material & Category → Quantity & Price → Evidence Metadata → Site & Review) + device-local offline drafts (`AsyncStorage`). |
| `/workspace` | Signed-in / Demo | Role-scoped action center, lot lifecycle management, quick edit on `draft`/`needs_changes`, reviewer feedback visibility, jump links. |
| `/activity` | Producer / Buyer | Inquiries (accept/decline/withdraw) + Orders with stage progress bar, server-driven `permittedActions`, partial pickup/delivery handoff forms, dispute form, full event audit trail. |
| `/review` | Reviewer only | Restricted internal queue for pending lots, illustrative order documentation gates, org verifications, open disputes, and EPR specialist reviews (mandatory written reasons). |
| `/ledger` | Org members | Site-specific, stream-specific append-only event totals & log, measurement basis explanation, record generation or evidence-backed `processed_confirmed`. |
| `/epr` | Producer / Compliance | Bounded EPR intake (legal role, stream, category, FY, reg ref, notes) & register; never computes obligations from scrap weights. |
| `/organisation` | Org members | Org verification status badge, submit verification, create new org, add sites, invite users with site assignments, attach org evidence. |
| `/profile` | All pilot users | Demo Simulation vs Production Sign-In explanation, role descriptions, API health/endpoint display, demo reset button, mobile sub-workspace links. |
| `/trust` | Public & Pilot | Plain-language explanation of pilot scope, process safeguards, and all 6 regulatory boundaries. |

---

## 6. Accessibility & Engineering Hygiene

- Minimum `44px` touch targets across all buttons, tabs, and filter chips (`minHeight: 44–48`).
- Explicit `accessibilityRole`, `accessibilityLabel`, and `accessibilityState` on interactive controls.
- `keyboardShouldPersistTaps="handled"` on `ScrollView` so forms work smoothly on mobile keyboards.
- Readable contrast ratios across all text, inputs, and status badges.
