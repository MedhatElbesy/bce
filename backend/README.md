# BCE Backend

NestJS + MongoDB (Mongoose) backend for the Business Analysis Platform. Architecture baseline: `../FINAL_ARCHITECTURE_DECISIONS_V4.md`. Database design: `../docs/modules/Module_38_MongoDB_Database_Architecture_and_Mongoose_Schemas.md`.

This is a scaffold only — no domain modules, schemas, controllers, or services beyond the default health check. Module 38's schemas are implemented in a subsequent step.

## Setup

```bash
npm install
cp .env.example .env   # fill in MONGODB_URI and JWT secrets
```

## Run

```bash
npm run start:dev
```

## Test

```bash
npm test        # unit tests
npm run test:e2e  # requires a reachable MongoDB at MONGODB_URI
```
