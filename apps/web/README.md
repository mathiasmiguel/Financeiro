# Financeiro Web

Next.js App Router dashboard for the Financeiro monorepo. Start it from the
repository root with `pnpm --filter @financeiro/web dev`.

The app includes the overview dashboard, transaction search and category
grouping, manual transaction/split forms, account and credit-card views, and
Open Finance API handlers. When Pluggy credentials are absent, all displayed
bank data comes from the core mock provider. Manual entries and splits are
session-only demo data.

Copy `.env.example` to `.env.local` for live Pluggy use. Live account routes
require `FINANCEIRO_ACCESS_PASSWORD` and an `APP_SESSION_SECRET` of at least 32
characters; keep all integration credentials server-only. Configure
`PLUGGY_WEBHOOK_SECRET` and `PLUGGY_WEBHOOK_URL` to accept signed webhook events.
Production login protection also requires `UPSTASH_REDIS_REST_URL` and
`UPSTASH_REDIS_REST_TOKEN` for a shared rate-limit store. The app fails closed
for live login if this store is unavailable; local development uses an
instance-local limiter. Configure the reverse proxy to set a trusted
`X-Real-IP` header.
Webhook receipt is acknowledged, but durable event handling needs a database
repository.
