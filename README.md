# MedhaVerse

A Rajasthan-first industrial waste-to-resource exchange. This repository started with only a README. It now contains an Expo universal web/mobile frontend and a TypeScript API. The public site and demo workflow are illustrative; no real exchange or EPR compliance is represented.

## Run the pilot locally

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

The API defaults to `http://127.0.0.1:4000`. For a real phone, set `HOST=0.0.0.0` for the API and set `EXPO_PUBLIC_API_URL` to your computer's LAN address in `apps/app/.env`; for Android emulator the app defaults to `http://10.0.2.2:4000`. The API's in-memory demo resets on restart.

Select **Producer**, **Buyer** or **Reviewer** in the top bar. Producer creates/submits a lot; reviewer publishes it; buyer inquires; producer accepts; reviewer approves the *illustrative demo check*; producer records pickup and delivery; buyer accepts. EPR intake only creates a `needs_expert_review` record.

## Project map

- `apps/app`: Expo Router pages for the public website and native app.
- `apps/api`: Fastify REST API; PostgreSQL SQL schema; `pg-mem` for local, synthetic demo.
- `apps/api/test`: workflow and tenant/state regression test.

## Production prerequisites

The current build is an **interactive pilot**, not a live regulated marketplace. Production requires configured PostgreSQL, Supabase Auth, verified membership and platform reviewer provisioning, persistent private document storage, category-specific permit checks, a trusted EPR rules review, evidence capture for physical events, notifications, monitoring and backups. Demo role switching is not authentication; `DEMO_MODE=true` is rejected when `NODE_ENV=production`. The `npm run start` API command defaults to real authentication and database settings and fails when those are missing. Never deploy the illustrative demo as a real trading service.
