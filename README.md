# Financeiro

Personal-finance monorepo for Web and native mobile, built with pnpm
workspaces and Turborepo.

## Requirements and installation

- Node.js compatible with the installed Expo SDK
- pnpm 10 (the exact package-manager version is specified in the root
  `package.json`)
- For native simulators: Android Studio/Android SDK or Xcode on macOS

From the repository root:

```sh
pnpm install
pnpm typecheck
```

`packages/core` holds shared TypeScript types, categorization, Open Finance
providers, and TanStack Query hooks. `packages/database` contains the PostgreSQL
Prisma schema.

## Run Web and Mobile

Start each app in a separate terminal from the repository root:

```sh
pnpm --filter @financeiro/web dev
```

Open [http://localhost:3000](http://localhost:3000) for the Next.js dashboard.

```sh
pnpm --filter @financeiro/mobile start
```

Use the Expo terminal to open Android/iOS simulators or scan its QR code with a
compatible Expo Go client. The app can also run in a browser with:

```sh
pnpm --filter @financeiro/mobile web
```

The mobile app uses Expo Router tabs and NativeWind, and consumes the shared
provider hooks and types from `@financeiro/core`. Its mock accounts and
transactions are synthetic demo data. Manual transactions, category edits, and
hidden transactions are kept in memory for the current app session.

## Open Finance and secrets

`createOpenFinanceProvider()` selects the Pluggy adapter when both
`PLUGGY_CLIENT_ID` and `PLUGGY_CLIENT_SECRET` are available to a server process;
otherwise it selects the Brazilian mock provider. A partial Pluggy configuration
is an error. Never put Pluggy credentials in the mobile app or a client-side
environment file. The mobile app currently uses the mock provider; live
connections must go through a trusted backend.

For Web Pluggy setup, copy `apps/web/.env.example` to
`apps/web/.env.local`. Live Web access requires `FINANCEIRO_ACCESS_PASSWORD`,
an `APP_SESSION_SECRET` of at least 32 characters, and Upstash Redis
`UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN` for shared login
rate-limiting. Configure the reverse proxy to provide a trusted `X-Real-IP`.
Set a webhook secret and URL before registering `/api/webhooks/pluggy`. Webhook
signatures are validated, but durable sync requires a database-backed event
repository.

The mock provider generates Nubank, Itaú, and Banco do Brasil demo accounts and
60 days of categorized transactions. Web manual entries and splits, and mobile
manual entries and transaction edits, are session-only demo data.

## Validate and database commands

```sh
pnpm typecheck
pnpm lint
pnpm test
pnpm build
```

Set `DATABASE_URL` to a PostgreSQL connection string before running:

```sh
pnpm db:validate
pnpm db:generate
```

`OpenFinanceItem.encryptedCredentials` is reserved for an encrypted credential
envelope; credential encryption and decryption belong in the integration
service, not in the database schema.
