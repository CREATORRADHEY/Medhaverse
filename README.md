# MedhaVerse

A Rajasthan-first B2B industrial surplus and waste-to-resource exchange. This repository contains an Expo universal web/mobile frontend (`apps/app`) and a modular Fastify/TypeScript API (`apps/api`). The public site and demo workflow are illustrative; no real exchange, government accreditation, or statutory EPR compliance is represented.

## Run the pilot locally (macOS)

Requires Node.js 22+ and npm. Open two terminals:

```bash
cd apps/api
npm ci
npm run dev
```

```bash
cd apps/app
npm ci
npm run web
```

For mobile simulators or devices from `apps/app`:
- **iOS Simulator**: `npm run ios` (connects to `http://127.0.0.1:4000` by default).
- **Android Emulator**: `npm run android` (automatically connects to `http://10.0.2.2:4000`).
- **Physical phone on LAN**: run the API with `HOST=0.0.0.0 npm run dev` and set `EXPO_PUBLIC_API_URL=http://<YOUR_MAC_LAN_IP>:4000` in `apps/app/.env`.

The API's `pg-mem` pilot database resets on restart (or via `POST /v1/demo/reset` in `DEMO_MODE=true`).

## Pilot roles (clearly simulated, not production auth)

Use the **Demo Simulation** role bar to switch between:
- **Producer Owner** (`Aravali Packaging Works (Demo)` & `Marwar Polymer Works (Demo)`): manage organisations, sites, invites, lots, inquiries, orders, and ledger.
- **Site Operator** (`Sitapura Unit, Jaipur`): restricted to assigned sites only (`RIICO Bhiwadi Unit` is blocked).
- **Buyer** (`Pink City Paper Recyclers (Demo)`): discover verified published lots, submit inquiries, accept or dispute deliveries.
- **Compliance**: manage EPR applicability intake and inspect site ledger records.
- **Reviewer**: restricted internal queue for organisation verification, lot publication/classification review, illustrative order checks, dispute resolution, and EPR expert review.

## Project map

- `apps/app/src/app/`: Expo Router universal screens (Home, Explore/Discover, Lot Detail, 4-step Capture, Workspace/Materials, Activity/Exchanges, Review Queue, Site Ledger, EPR Intake, Organisation/Sites/People, Profile, Trust).
- `apps/app/src/components/`: Editorial UI primitives and `MaterialOrbit`.
- `apps/app/src/lib/`: Typed API client, session context, local offline lot drafts, and static preview fallback.
- `apps/api/src/db/`: PostgreSQL schema (`schema.sql`), synthetic Rajasthan pilot seed (`seed.ts`), database initialisation.
- `apps/api/src/auth/`: Identity & server-side policy enforcement (membership, site assignments, org status gates, reviewer boundary).
- `apps/api/src/modules/`: Domain modules (`organisations`, `lots`, `evidence`, `exchanges`, `review`, `ledger`, `epr`, `state-machines`, `units`, `idempotency`, `audit`).
- `apps/api/test/`: Automated workflow, isolation, concurrency, exception, and EPR tests.
- `docs/API_AND_GATES.md`: State machines, API contracts, and exact blocked production gates.

## Checks & tests

```bash
npm run test:api
npm run check
npm --prefix apps/app run lint
```

## Production prerequisites

The current build is an **interactive pilot**, not a live regulated marketplace. Production (`NODE_ENV=production`) rejects `DEMO_MODE=true` and `x-demo-actor`. See [docs/API_AND_GATES.md](docs/API_AND_GATES.md) for the exact blocked production gates (Supabase Auth JWTs, persistent PostgreSQL migrations, private object storage, category-specific permit rules, and qualified reviewer provisioning).
