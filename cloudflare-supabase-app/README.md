# pOS Tenant — Cloudflare + Supabase

This directory is a working copy of the supplied `src/` and `public/` snapshot, kept separate from the existing checkout app.

## Platform layout

- **Cloudflare Workers** runs TanStack Start and its server functions.
- **Supabase Auth** handles browser sign-in and server-verified sessions.
- **Supabase Storage** holds private user files and payment-reading JSON. The app checks tenancy ownership before serving a file.
- **Supabase Postgres** remains the Drizzle data layer, reached from Workers through **Cloudflare Hyperdrive**.
- **Anthropic** and VAPID keys are Cloudflare Worker secrets.

## Important: source snapshot is incomplete

The supplied ZIP did not include the original database schema. A deliberately incomplete `db/schema.ts` placeholder is included to make the Cloudflare scaffold buildable; `db/index.ts` refuses database access until the original schema is restored.

No production schema or row-level security policy has been invented here. Before using real data, restore and review the original schema and authorization model. The current server code enforces owner/tenant access in server functions; it uses a privileged database connection and must never expose that connection to browser code.

## Setup

1. Install dependencies with `npm install`.
2. Copy `.env.example` to `.env` and set the Supabase project URL and publishable key.
3. Copy the Supavisor **session** pooler connection URI from Supabase, export it in your shell as `SUPABASE_DB_URL`, then configure Hyperdrive:

   ```sh
   npx wrangler hyperdrive create pos-tenant-db --connection-string="$SUPABASE_DB_URL"
   ```

   Replace the placeholder `id` in `wrangler.jsonc` with the returned Hyperdrive ID.
4. Create the private Storage bucket by applying `supabase/migrations/20261203000000_private_storage.sql`.
5. Copy `.dev.vars.example` to `.dev.vars` and fill in the server-only values. For production, add the same secrets with `wrangler secret put`; never commit `.dev.vars`.
6. Generate a VAPID key pair once (`npx web-push generate-vapid-keys`) and set both VAPID secrets. Keep the public key and private key paired.
7. Generate Worker types:

   ```sh
   npm run cf-typegen
   ```

8. Restore and validate the original database schema before running the app or deploying with `npm run deploy`.

Configure Supabase Auth email redirects to the deployed app's `/welcome` URL and enable email/password sign-in in the Supabase dashboard.
