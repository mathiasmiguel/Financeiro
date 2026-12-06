import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import type {
  ConnectTokenRequest,
  OpenFinanceProvider,
  TransactionFilters,
} from "../services/open-finance/types.js";

export const openFinanceQueryKeys = {
  all: (source: OpenFinanceProvider["source"], scope = "default") =>
    ["open-finance", source, scope] as const,
  items: (source: OpenFinanceProvider["source"], scope = "default") =>
    [...openFinanceQueryKeys.all(source, scope), "items"] as const,
  accounts: (
    source: OpenFinanceProvider["source"],
    itemId: string,
    scope = "default",
  ) => [...openFinanceQueryKeys.all(source, scope), "accounts", itemId] as const,
  transactions: (
    source: OpenFinanceProvider["source"],
    accountId: string,
    filters: TransactionFilters = {},
    scope = "default",
  ) =>
    [
      ...openFinanceQueryKeys.all(source, scope),
      "transactions",
      accountId,
      filters,
    ] as const,
};

export function useOpenFinanceItems(
  provider: OpenFinanceProvider,
  scope = "default",
) {
  return useQuery({
    queryKey: openFinanceQueryKeys.items(provider.source, scope),
    queryFn: () => provider.listItems(),
  });
}

export function useOpenFinanceAccounts(
  provider: OpenFinanceProvider,
  itemId: string | undefined,
  scope = "default",
) {
  return useQuery({
    queryKey: openFinanceQueryKeys.accounts(
      provider.source,
      itemId ?? "",
      scope,
    ),
    queryFn: () => provider.listAccounts(itemId!),
    enabled: Boolean(itemId),
  });
}

export function useOpenFinanceTransactions(
  provider: OpenFinanceProvider,
  accountId: string | undefined,
  filters: TransactionFilters = {},
  scope = "default",
) {
  return useQuery({
    queryKey: openFinanceQueryKeys.transactions(
      provider.source,
      accountId ?? "",
      filters,
      scope,
    ),
    queryFn: () => provider.listTransactions(accountId!, filters),
    enabled: Boolean(accountId),
  });
}

export function useCreateConnectToken(
  provider: OpenFinanceProvider,
  scope = "default",
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (request: ConnectTokenRequest = {}) =>
      provider.createConnectToken(request),
    onSuccess: () =>
      queryClient.invalidateQueries({
        queryKey: openFinanceQueryKeys.items(provider.source, scope),
      }),
  });
}

export function useSynchronizeOpenFinance(
  provider: OpenFinanceProvider,
  scope = "default",
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => provider.synchronize(),
    onSuccess: () =>
      queryClient.invalidateQueries({
        queryKey: openFinanceQueryKeys.all(provider.source, scope),
      }),
  });
}
