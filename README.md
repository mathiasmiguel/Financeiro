# Financeiro

## Monorepo foundation

The workspace uses pnpm and Turborepo. Its initial packages are:

- `packages/core`: shared TypeScript schemas, types, and transaction categorization.
- `packages/database`: the PostgreSQL Prisma schema.

Install dependencies with `pnpm install`, then run `pnpm typecheck`, `pnpm test`,
and `pnpm build` from the repository root. Set `DATABASE_URL` to a PostgreSQL
connection string before running `pnpm db:validate` or `pnpm db:generate`.

`OpenFinanceItem.encryptedCredentials` is reserved for an encrypted credential
envelope; credential encryption and decryption belong in the integration service,
not in the database schema.