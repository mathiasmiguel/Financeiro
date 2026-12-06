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
  all: (source: OpenFinanceProvider["source"], scope: string) =>
    ["open-finance", source, scope] as const,
  items: (source: OpenFinanceProvider["source"], scope: string) =>
    [...openFinanceQueryKeys.all(source, scope), "items"] as const,
  snapshot: (source: OpenFinanceProvider["source"], scope: string) =>
    [...openFinanceQueryKeys.all(source, scope), "snapshot"] as const,
  accounts: (
    source: OpenFinanceProvider["source"],
    itemId: string,
    scope: string,
  ) => [...openFinanceQueryKeys.all(source, scope), "accounts", itemId] as const,
  transactions: (
    source: OpenFinanceProvider["source"],
    accountId: string,
    filters: TransactionFilters,
    scope: string,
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
  scope: string,
) {
  return useQuery({
    queryKey: openFinanceQueryKeys.items(provider.source, scope),
    queryFn: () => provider.listItems(),
  });
}

export function useOpenFinanceSnapshot(
  provider: OpenFinanceProvider,
  scope: string,
) {
  return useQuery({
    queryKey: openFinanceQueryKeys.snapshot(provider.source, scope),
    queryFn: () => provider.synchronize(),
  });
}

export function useOpenFinanceAccounts(
  provider: OpenFinanceProvider,
  itemId: string | undefined,
  scope: string,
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
  scope: string,
  filters: TransactionFilters = {},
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

export function useCreateConnectToken(provider: OpenFinanceProvider) {
  return useMutation({
    mutationFn: (request: ConnectTokenRequest = {}) =>
      provider.createConnectToken(request),
  });
}

export function useSynchronizeOpenFinance(
  provider: OpenFinanceProvider,
  scope: string,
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
