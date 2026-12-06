"use client";

import {
  useOpenFinanceSnapshot,
  useSynchronizeOpenFinance,
} from "@financeiro/core/hooks";
import {
  createOpenFinanceProvider,
  type OpenFinanceAccount,
  type OpenFinanceItem,
  type OpenFinanceTransaction,
} from "@financeiro/core/services/open-finance";
import { createContext, useContext, useMemo, useState } from "react";

const provider = createOpenFinanceProvider({ environment: {} });
const userScope = "mobile-demo-user";

interface FinanceData {
  accounts: OpenFinanceAccount[];
  items: OpenFinanceItem[];
  transactions: OpenFinanceTransaction[];
  isLoading: boolean;
  error?: Error;
  isSyncing: boolean;
  syncError?: Error;
  sync: () => void;
  addTransaction: (transaction: OpenFinanceTransaction) => void;
  setTransactionCategory: (id: string, categoryId: string) => void;
  hideTransaction: (id: string) => void;
}

const FinanceContext = createContext<FinanceData | null>(null);

export function FinanceDataProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const snapshot = useOpenFinanceSnapshot(provider, userScope);
  const synchronize = useSynchronizeOpenFinance(provider, userScope);
  const [manualTransactions, setManualTransactions] = useState<
    OpenFinanceTransaction[]
  >([]);
  const [hiddenIds, setHiddenIds] = useState<string[]>([]);
  const [categoryOverrides, setCategoryOverrides] = useState<
    Record<string, string>
  >({});
  const transactions = useMemo(
    () => [
      ...(snapshot.data?.transactions ?? [])
        .filter((transaction) => !hiddenIds.includes(transaction.id))
        .map((transaction) => ({
          ...transaction,
          categoryId:
            categoryOverrides[transaction.id] ?? transaction.categoryId,
        })),
      ...manualTransactions,
    ],
    [
      categoryOverrides,
      hiddenIds,
      manualTransactions,
      snapshot.data?.transactions,
    ],
  );

  return (
    <FinanceContext.Provider
      value={{
        accounts: snapshot.data?.accounts ?? [],
        items: snapshot.data?.items ?? [],
        transactions,
        isLoading: snapshot.isPending,
        ...(snapshot.error instanceof Error ? { error: snapshot.error } : {}),
        isSyncing: synchronize.isPending,
        ...(synchronize.error instanceof Error
          ? { syncError: synchronize.error }
          : {}),
        sync: () => synchronize.mutate(),
        addTransaction: (transaction) =>
          setManualTransactions((current) => [transaction, ...current]),
        setTransactionCategory: (id, categoryId) => {
          setCategoryOverrides((current) => ({ ...current, [id]: categoryId }));
          setManualTransactions((current) =>
            current.map((transaction) =>
              transaction.id === id ? { ...transaction, categoryId } : transaction,
            ),
          );
        },
        hideTransaction: (id) => {
          setHiddenIds((current) =>
            current.includes(id) ? current : [...current, id],
          );
          setManualTransactions((current) =>
            current.filter((transaction) => transaction.id !== id),
          );
        },
      }}
    >
      {children}
    </FinanceContext.Provider>
  );
}

export function useFinanceData(): FinanceData {
  const context = useContext(FinanceContext);
  if (!context) {
    throw new Error("useFinanceData must be used within FinanceDataProvider.");
  }
  return context;
}
