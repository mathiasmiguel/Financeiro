import { createOpenFinanceProvider } from "@financeiro/core/services/open-finance";

type Provider = ReturnType<typeof createOpenFinanceProvider>;

const globalForProvider = globalThis as typeof globalThis & {
  openFinanceProvider?: Provider;
};

export function getOpenFinanceProvider(): Provider {
  globalForProvider.openFinanceProvider ??= createOpenFinanceProvider();
  return globalForProvider.openFinanceProvider;
}
