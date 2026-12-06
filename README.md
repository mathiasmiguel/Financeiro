# Financeiro

## Monorepo foundation

The workspace uses pnpm and Turborepo. Its packages include:

- `packages/core`: shared TypeScript schemas, transaction categorization, Open Finance providers, and TanStack Query hooks.
- `packages/database`: the PostgreSQL Prisma schema.

Install dependencies with `pnpm install`, then run `pnpm typecheck`, `pnpm test`,
and `pnpm build` from the repository root. Set `DATABASE_URL` to a PostgreSQL
connection string before running `pnpm db:validate` or `pnpm db:generate`.

`OpenFinanceItem.encryptedCredentials` is reserved for an encrypted credential
envelope; credential encryption and decryption belong in the integration service,
not in the database schema.

## Open Finance

`createOpenFinanceProvider()` selects the Pluggy adapter when both
`PLUGGY_CLIENT_ID` and `PLUGGY_CLIENT_SECRET` are available in the server
environment. Otherwise it selects the Brazilian mock provider, which generates
Nubank, Itaú, and Banco do Brasil accounts with 60 days of categorized
transactions. A partial Pluggy configuration is treated as an error. The
optional `PLUGGY_BASE_URL` supports alternate Pluggy API environments.

Keep Pluggy credentials and the provider factory on the server. Use the
provider-neutral hooks exported from `@financeiro/core/hooks` in React apps,
inside a TanStack Query `QueryClientProvider`, and pass a user-specific scope
to each hook so cached financial data remains isolated between signed-in users.
The Pluggy adapter creates short-lived Connect tokens for the client; it never
returns the server API key or client secret.

## Web app

Start the dashboard with `pnpm --filter @financeiro/web dev` and open
`http://localhost:3000`. The app uses the mock provider automatically when
Pluggy credentials are not set. Its generated accounts and transactions are
demo data; manual transactions and splits remain in client memory for the
current session.

To connect Pluggy, copy `apps/web/.env.example` to `apps/web/.env.local` and
provide server-only credentials. Live API data is gated by a single-user
password session: set `FINANCEIRO_ACCESS_PASSWORD` and an
`APP_SESSION_SECRET` with at least 32 characters. Configure a webhook secret
and URL before registering the `/api/webhooks/pluggy` endpoint. The webhook
route validates an HMAC-SHA256 signature and acknowledges supported events;
durable webhook synchronization requires a database-backed repository.

The web app is scaffolded with Next.js App Router, Tailwind CSS, and shadcn/ui
configuration. Shared visual primitives live in `apps/web/components/ui`; core
Open Finance hooks and services are imported from `@financeiro/core`.