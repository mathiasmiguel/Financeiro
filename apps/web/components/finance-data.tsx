"use client";

import {
  useOpenFinanceSnapshot,
  useSynchronizeOpenFinance,
} from "@financeiro/core/hooks";
import type {
  OpenFinanceTransaction,
  OpenFinanceTransactionType,
} from "@financeiro/core/services/open-finance";
import { createContext, useContext, useMemo, useState } from "react";
import { openFinanceClient } from "@/lib/open-finance-client";

const USER_SCOPE = "financeiro-single-user";

interface FinanceDataValue {
  accounts: NonNullable<ReturnType<typeof useOpenFinanceSnapshot>["data"]>["accounts"];
  items: NonNullable<ReturnType<typeof useOpenFinanceSnapshot>["data"]>["items"];
  transactions: OpenFinanceTransaction[];
  isLoading: boolean;
  error?: Error;
  isSyncing: boolean;
  syncError?: Error;
  synchronize: () => void;
  addTransaction: (transaction: OpenFinanceTransaction) => void;
  splitTransaction: (
    originalId: string,
    transactions: OpenFinanceTransaction[],
  ) => void;
}

const FinanceDataContext = createContext<FinanceDataValue | null>(null);

export function FinanceDataProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const snapshot = useOpenFinanceSnapshot(openFinanceClient, USER_SCOPE);
  const sync = useSynchronizeOpenFinance(openFinanceClient, USER_SCOPE);
  const [manualTransactions, setManualTransactions] = useState<
    OpenFinanceTransaction[]
  >([]);
  const [hiddenTransactionIds, setHiddenTransactionIds] = useState<string[]>(
    [],
  );
  const transactions = useMemo(
    () => [
      ...(snapshot.data?.transactions ?? []).filter(
        (transaction) => !hiddenTransactionIds.includes(transaction.id),
      ),
      ...manualTransactions,
    ],
    [snapshot.data?.transactions, manualTransactions, hiddenTransactionIds],
  );

  const value: FinanceDataValue = {
    accounts: snapshot.data?.accounts ?? [],
    items: snapshot.data?.items ?? [],
    transactions,
    isLoading: snapshot.isPending,
    ...(snapshot.error instanceof Error ? { error: snapshot.error } : {}),
    isSyncing: sync.isPending,
    ...(sync.error instanceof Error ? { syncError: sync.error } : {}),
    synchronize: () => sync.mutate(),
    addTransaction: (transaction) =>
      setManualTransactions((current) => [transaction, ...current]),
    splitTransaction: (originalId, splits) => {
      setHiddenTransactionIds((current) => [...current, originalId]);
      setManualTransactions((current) => [...splits, ...current]);
    },
  };

  return (
    <FinanceDataContext.Provider value={value}>
      {children}
    </FinanceDataContext.Provider>
  );
}

export function useFinanceData() {
  const value = useContext(FinanceDataContext);
  if (!value) {
    throw new Error("useFinanceData must be used within FinanceDataProvider.");
  }
  return value;
}

export const categoryLabels: Record<string, string> = {
  alimentacao: "Alimentação",
  assinaturas: "Assinaturas",
  lazer: "Lazer",
  moradia: "Moradia",
  renda: "Renda",
  saude: "Saúde",
  transferencias: "Transferências",
  transporte: "Transporte",
};

export const categoryColors: Record<string, string> = {
  alimentacao: "#34d399",
  assinaturas: "#818cf8",
  lazer: "#fbbf24",
  moradia: "#f472b6",
  renda: "#2dd4bf",
  saude: "#fb7185",
  transferencias: "#38bdf8",
  transporte: "#a78bfa",
};

export function categoryLabel(categoryId: string | null): string {
  return categoryId
    ? categoryLabels[categoryId] ?? "Outros"
    : "Sem categoria";
}

export function transactionTypeLabel(type: OpenFinanceTransactionType) {
  return {
    EXPENSE: "Despesa",
    INCOME: "Receita",
    TRANSFER: "Transferência",
  }[type];
}
