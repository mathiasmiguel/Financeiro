import { MockOpenFinanceProvider } from "./mock-provider.js";
import { PluggyAdapter } from "./pluggy-adapter.js";
import type { OpenFinanceProvider } from "./types.js";

export { MockOpenFinanceProvider } from "./mock-provider.js";
export { PluggyAdapter } from "./pluggy-adapter.js";
export type {
  ConnectToken,
  ConnectTokenRequest,
  OpenFinanceAccount,
  OpenFinanceAccountType,
  OpenFinanceItem,
  OpenFinanceItemStatus,
  OpenFinanceProvider,
  OpenFinanceSyncSnapshot,
  OpenFinanceTransaction,
  OpenFinanceTransactionType,
  TransactionFilters,
} from "./types.js";

export interface OpenFinanceEnvironment {
  PLUGGY_CLIENT_ID?: string;
  PLUGGY_CLIENT_SECRET?: string;
  PLUGGY_BASE_URL?: string;
}

export interface CreateOpenFinanceProviderOptions {
  environment?: OpenFinanceEnvironment;
  mock?: ConstructorParameters<typeof MockOpenFinanceProvider>[0];
  pluggy?: Pick<
    ConstructorParameters<typeof PluggyAdapter>[0],
    "fetcher" | "now"
  >;
}

function getRuntimeEnvironment(): OpenFinanceEnvironment {
  const runtime = globalThis as typeof globalThis & {
    process?: { env?: OpenFinanceEnvironment };
  };
  return runtime.process?.env ?? {};
}

export function createOpenFinanceProvider(
  options: CreateOpenFinanceProviderOptions = {},
): OpenFinanceProvider {
  const environment = options.environment ?? getRuntimeEnvironment();
  const clientId = environment.PLUGGY_CLIENT_ID?.trim();
  const clientSecret = environment.PLUGGY_CLIENT_SECRET?.trim();
  if (!clientId && !clientSecret) {
    return new MockOpenFinanceProvider(options.mock);
  }
  if (!clientId || !clientSecret) {
    throw new Error(
      "PLUGGY_CLIENT_ID and PLUGGY_CLIENT_SECRET must both be configured.",
    );
  }
  return new PluggyAdapter({
    clientId,
    clientSecret,
    ...(environment.PLUGGY_BASE_URL
      ? { baseUrl: environment.PLUGGY_BASE_URL }
      : {}),
    ...options.pluggy,
  });
}
