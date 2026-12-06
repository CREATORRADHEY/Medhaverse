# MedhaVerse

A Rajasthan-first B2B industrial surplus and waste-to-resource exchange. This repository contains an Expo universal web/mobile frontend (`apps/app`), a modular Fastify/TypeScript API (`apps/api`), and full architecture/product specifications (`docs/`). The public site and demo workflow are illustrative; no real exchange, government accreditation, or statutory EPR compliance is represented.

## Documentation

1. [01 — PRD](docs/01-prd.md)
2. [02 — Architecture](docs/02-architecture.md)
3. [03 — Workflows & State Machines](docs/03-workflow.md)
4. [04 — UI/UX Specification](docs/04-ui-ux.md)
5. [05 — Backend & Functionalities](docs/05-backend-and-functionalities.md)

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

## Checks & tests

```bash
npm run test:api
npm run check
npm run lint
```

## Production prerequisites

The current build is an **interactive pilot**, not a live regulated marketplace. Production (`NODE_ENV=production`) rejects `DEMO_MODE=true` and `x-demo-actor`. See [docs/02-architecture.md](docs/02-architecture.md) for the exact blocked production gates.
