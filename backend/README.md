# Jal Access API

Standalone Node.js, Express, and TypeScript API. Supabase provides phone OTP authentication and access-token verification only; all application profiles and operational data are stored in MySQL.

## Configure MySQL and create the schema

Install dependencies and copy the environment template:

```powershell
npm install --prefix backend
Copy-Item backend/.env.example backend/.env
```

Edit `backend/.env` locally and configure:

- `MYSQL_HOST`, `MYSQL_PORT`, `MYSQL_USER`, `MYSQL_PASSWORD`, and `MYSQL_DATABASE` (defaults to `Jalaccess`).
- `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` for phone OTP token verification.
- `FRONTEND_ORIGINS` for the allowed frontend origins.
- Optional server-only `RAZORPAY_*` and `OPENAI_*` integration credentials.

Do not paste secrets into chat or commit `backend/.env`. The configured MySQL account must be able to create the database and tables. Run from the project root:

```powershell
npm run db:migrate
```

This creates the configured database if needed and applies [`database/schema.sql`](./database/schema.sql), which defines profiles, tubewells, farmer connections, pricing, availability, bookings, payments, notifications, audit logs, and API rate-limit records.

To insert sample records for local development only, explicitly enable seeding:

```powershell
$env:ALLOW_DEVELOPMENT_SEED="true"
npm run db:seed
```

The seed command refuses production mode and is idempotent. Do not seed production. New users receive a farmer/owner role based on verified Supabase metadata; administrator access must be granted by a trusted operator directly in MySQL.

## Run and build

From the project root, run the API in development:

```powershell
npm run dev:backend
```

It listens on `http://localhost:4000`. The root `/` returns API information, `/health` is a liveness endpoint, and `/api/health` reports whether optional integrations are configured.

```powershell
npm run build:backend
npm run start:backend
```

## Authentication and authorization

Every application API request except `/api/health` and the Razorpay webhook requires a Supabase bearer access token. The API validates the token with Supabase Auth, loads or creates the corresponding MySQL profile, rejects suspended profiles, and applies role and ownership checks in each SQL query/transaction. The API does not use Supabase database tables, PostgreSQL migrations, RLS, or a Supabase service-role key for application data.

## Routes

| Route | Methods | Access |
| --- | --- | --- |
| `/api/health` | GET | Public |
| `/api/profile` | GET, PATCH | Signed-in user |
| `/api/notifications` | GET, PATCH | Signed-in user |
| `/api/tubewells` | GET | Farmer, owner, administrator |
| `/api/tubewells` | POST | Owner |
| `/api/tubewells/connect` | POST | Farmer |
| `/api/tubewells/:id` | PATCH | Owner |
| `/api/tubewells/:id/pricing` | POST | Owner |
| `/api/availability` | GET, POST | Farmer/owner (GET); owner (POST) |
| `/api/availability/:id` | PATCH | Owner |
| `/api/bookings` | GET | Farmer, owner, administrator |
| `/api/bookings` | POST | Farmer |
| `/api/bookings/:id` | PATCH | Farmer, owner |
| `/api/payments` | GET | Farmer, owner |
| `/api/payments/cash` | POST | Owner |
| `/api/payments/order` and `/api/payments/verify` | POST | Farmer |
| `/api/payments/webhook` | POST | Razorpay signature |
| `/api/farmers` and `/api/owner/summary` | GET | Owner |
| `/api/admin` | GET, PATCH | Administrator |
| `/api/ai` | POST | Farmer, owner |

Database workflows use parameterized SQL, transactions, server-side price calculation, idempotency constraints, overlap checks, ownership validation, and rate limits. Online payment records are verified server-side and pending online payments are unique per booking.

## Checks

```powershell
npm run typecheck:backend
npm run test:backend
```
