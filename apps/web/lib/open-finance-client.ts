"use client";

import type {
  ConnectToken,
  ConnectTokenRequest,
  OpenFinanceAccount,
  OpenFinanceItem,
  OpenFinanceProvider,
  OpenFinanceSyncSnapshot,
  OpenFinanceTransaction,
  TransactionFilters,
} from "@financeiro/core/services/open-finance";

async function requestSnapshot(method: "GET" | "POST" = "GET") {
  const response = await fetch("/api/open-finance/sync", {
    method,
    headers: method === "POST" ? { "Content-Type": "application/json" } : {},
    cache: "no-store",
  });
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new Error(body?.error ?? "Não foi possível sincronizar suas contas.");
  }
  return (await response.json()) as OpenFinanceSyncSnapshot;
}

export const openFinanceClient: OpenFinanceProvider = {
  source: "mock",
  async synchronize() {
    return requestSnapshot("POST");
  },
  async listItems(): Promise<OpenFinanceItem[]> {
    return (await requestSnapshot()).items;
  },
  async listAccounts(itemId: string): Promise<OpenFinanceAccount[]> {
    return (await requestSnapshot()).accounts.filter(
      (account) => account.itemId === itemId,
    );
  },
  async listTransactions(
    accountId: string,
    filters: TransactionFilters = {},
  ): Promise<OpenFinanceTransaction[]> {
    const transactions = (await requestSnapshot()).transactions.filter(
      (transaction) => transaction.accountId === accountId,
    );
    return transactions.filter((transaction) => {
      const occurredAt = new Date(transaction.occurredAt).getTime();
      const from = filters.dateFrom
        ? new Date(filters.dateFrom).getTime()
        : Number.NEGATIVE_INFINITY;
      const to = filters.dateTo
        ? new Date(filters.dateTo).getTime()
        : Number.POSITIVE_INFINITY;
      return occurredAt >= from && occurredAt <= to;
    });
  },
  async createConnectToken(
    request: ConnectTokenRequest = {},
  ): Promise<ConnectToken> {
    const response = await fetch("/api/open-finance/connect-token", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ itemId: request.itemId }),
    });
    const body = await response.json().catch(() => null);
    if (!response.ok) {
      throw new Error(body?.error ?? "Não foi possível iniciar a conexão.");
    }
    return body as ConnectToken;
  },
};
