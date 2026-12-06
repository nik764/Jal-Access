# Jal Access frontend

The Next.js frontend is a separate application from the Express API. It uses Supabase only for phone OTP authentication and sends the signed-in access token to the backend for verification. Application profiles and project data are stored in MySQL through the backend.

## Local setup

From the project root, install both applications:

```powershell
npm install --prefix frontend
npm install --prefix backend
```

Copy `.env.example` to `.env.local` and set the Supabase project URL, public anon key, and `NEXT_PUBLIC_API_URL=http://localhost:4000`. Configure MySQL and the backend's Supabase verification settings in `backend/.env` using [`backend/.env.example`](../backend/.env.example). Follow the root [setup guide](../README.md) to create the MySQL schema.

Run the applications in separate terminals from the project root:

```powershell
npm run dev:backend
npm run dev:frontend
```

The frontend is at `http://localhost:3000`; the API is at `http://localhost:4000`.

## Phone OTP

1. Enable the Phone provider in the Supabase project's Authentication settings.
2. Configure an SMS provider in Supabase; do not put SMS provider credentials in this application.
3. Set Supabase Site URL and allowed redirect URLs for local development and deployed frontend origins.
4. Verify OTP using a test phone number. New accounts default to farmer unless verified Supabase user metadata explicitly marks the account as an owner. Administrator roles must be granted by a trusted operator in MySQL.

Supabase phone authentication remains separate from the MySQL application database. The API requires the Supabase URL and public anon key to validate access tokens.

## Local demo

The optional local demo does not use Supabase, MySQL, Razorpay, or OpenAI. It stores sample state in browser `localStorage` and is enabled only when both `DEMO_MODE=true` and `NEXT_PUBLIC_DEMO_MODE=true` are set, with a private `DEMO_SESSION_SECRET` in `.env.local`. Never enable demo mode on a public production deployment.

## Integrations

Razorpay and OpenAI are optional. Their credentials belong only in the backend environment. See [`backend/README.md`](../backend/README.md) for backend environment variables and API behavior. The frontend must use the backend's deployed origin for `NEXT_PUBLIC_API_URL`; configure the backend's `FRONTEND_ORIGINS` to allow the exact frontend origin.
