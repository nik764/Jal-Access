# Jal Access

Jal Access is a mobile-first water-session booking app for farmers and tubewell owners. The project is split into two independently runnable applications:

- [`frontend/`](./frontend/README.md): Next.js UI, Supabase phone-OTP login, and the isolated local demo.
- [`backend/`](./backend/README.md): Node.js/Express REST API, MySQL application data, and server-only payment/AI integrations.

Supabase is used only for phone OTP authentication and access-token verification. Profiles, roles, tubewells, bookings, payments, and other application data are stored in the separate MySQL database named `Jalaccess`. The frontend calls the Express API with the signed-in Supabase access token; the API verifies it and applies role/ownership checks before accessing MySQL.

## Run locally

Install dependencies separately:

```powershell
npm install --prefix frontend
npm install --prefix backend
```

Configure `frontend/.env.local` from [`frontend/.env.example`](./frontend/.env.example). Configure `backend/.env` from [`backend/.env.example`](./backend/.env.example), including your MySQL connection details and Supabase URL/anon key. Keep MySQL, Razorpay, and OpenAI secrets in `backend/.env` only. Do not send secrets in chat or commit either environment file.

Create the database and tables after configuring the backend environment:

```powershell
npm run db:migrate
```

The migration creates `Jalaccess` if necessary and applies [`backend/database/schema.sql`](./backend/database/schema.sql). The configured MySQL account needs permission to create the database and tables. Optional sample data is explicitly development-only:

```powershell
$env:ALLOW_DEVELOPMENT_SEED="true"
npm run db:seed
```

This seeds sample users and demo records; do not run it against production. Administrator roles must be granted by a trusted operator in MySQL.

Start two terminals from the project root:

```powershell
npm run dev:backend
```

```powershell
npm run dev:frontend
```

The UI runs at `http://localhost:3000`; the API listens on `http://localhost:4000`. Set `NEXT_PUBLIC_API_URL` to the backend's public URL for deployed environments and set `FRONTEND_ORIGINS` to the frontend origin(s) allowed by CORS.

The local demo remains available independently of Supabase and Express when both frontend demo flags are enabled and `DEMO_SESSION_SECRET` is set. Demo records stay in browser storage and are not written to MySQL.

## API capabilities

The Express API serves `/api/profile`, `/api/notifications`, `/api/tubewells`, `/api/availability`, `/api/bookings`, `/api/payments`, `/api/farmers`, `/api/owner/summary`, `/api/admin`, `/api/ai`, and `/api/health`. Payment webhooks are received at `/api/payments/webhook`.

See the [frontend setup guide](./frontend/README.md) for phone OTP and the [backend guide](./backend/README.md) for MySQL setup, migrations, sample data, API routes, and configuration.

## Validation

```powershell
npm run typecheck
npm test
npm run lint
npm run build
```
