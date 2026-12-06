"use client";

import type { OpenFinanceTransaction } from "@financeiro/core/services/open-finance";
import { useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  PanResponder,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFinanceData } from "@/providers/finance-provider";
import { formatCurrency, formatShortDate } from "@/utils/format";

const periods = [
  { label: "7 dias", days: 7 },
  { label: "30 dias", days: 30 },
  { label: "60 dias", days: 60 },
] as const;

const categories = [
  "alimentacao",
  "transporte",
  "moradia",
  "lazer",
  "saude",
  "assinaturas",
  "renda",
  "transferencias",
];

const categoryNames: Record<string, string> = {
  alimentacao: "Alimentação",
  transporte: "Transporte",
  moradia: "Moradia",
  lazer: "Lazer",
  saude: "Saúde",
  assinaturas: "Assinaturas",
  renda: "Renda",
  transferencias: "Transferências",
};

function TransactionRow({
  transaction,
  accountName,
  onCategorize,
  onHide,
}: {
  transaction: OpenFinanceTransaction;
  accountName: string;
  onCategorize: () => void;
  onHide: () => void;
}) {
  const [actionsVisible, setActionsVisible] = useState(false);
  const panResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_event, gesture) =>
        Math.abs(gesture.dx) > 12 && Math.abs(gesture.dx) > Math.abs(gesture.dy),
      onPanResponderRelease: (_event, gesture) => {
        if (gesture.dx < -45) setActionsVisible(true);
        if (gesture.dx > 45) setActionsVisible(false);
      },
    }),
  ).current;
  const isIncome = transaction.type === "INCOME";
  return (
    <View className="mb-3 overflow-hidden rounded-2xl border border-slate-800 bg-slate-900">
      <View
        className="flex-row items-center gap-3 px-4 py-4"
        {...panResponder.panHandlers}
      >
        <View
          className={`h-10 w-10 items-center justify-center rounded-xl ${
            isIncome ? "bg-emerald-400/10" : "bg-slate-800"
          }`}
        >
          <Text className={isIncome ? "text-emerald-300" : "text-slate-300"}>
            {isIncome ? "↗" : "↙"}
          </Text>
        </View>
        <View className="min-w-0 flex-1">
          <Text className="font-semibold text-slate-100" numberOfLines={1}>
            {transaction.description}
          </Text>
          <Text className="mt-1 text-xs text-slate-500" numberOfLines={1}>
            {accountName} · {categoryNames[transaction.categoryId ?? ""] ?? "Outros"} ·{" "}
            {formatShortDate(transaction.occurredAt)}
          </Text>
        </View>
        <Text
          className={`text-sm font-bold ${
            isIncome ? "text-emerald-300" : "text-slate-100"
          }`}
        >
          {isIncome ? "+" : "−"}
          {formatCurrency(transaction.amount)}
        </Text>
      </View>
      {actionsVisible && (
        <View className="flex-row border-t border-slate-800">
          <Pressable
            className="flex-1 items-center bg-indigo-400/10 py-3"
            onPress={() => {
              onCategorize();
              setActionsVisible(false);
            }}
          >
            <Text className="text-xs font-semibold text-indigo-200">
              Categorizar
            </Text>
          </Pressable>
          <Pressable
            className="flex-1 items-center bg-rose-400/10 py-3"
            onPress={onHide}
          >
            <Text className="text-xs font-semibold text-rose-200">Ocultar</Text>
          </Pressable>
        </View>
      )}
    </View>
  );
}

export default function TransactionsScreen() {
  const {
    accounts,
    transactions,
    isLoading,
    error,
    setTransactionCategory,
    hideTransaction,
  } = useFinanceData();
  const [period, setPeriod] = useState<(typeof periods)[number]["days"]>(30);
  const [accountFilter, setAccountFilter] = useState<string | null>(null);
  const [categoryFilter, setCategoryFilter] = useState<string | null>(null);
  const filtered = useMemo(() => {
    const earliest = Date.now() - period * 24 * 60 * 60 * 1000;
    return [...transactions]
      .filter(
        (transaction) =>
          new Date(transaction.occurredAt).getTime() >= earliest &&
          (!accountFilter || transaction.accountId === accountFilter) &&
          (!categoryFilter || transaction.categoryId === categoryFilter),
      )
      .sort(
        (left, right) =>
          new Date(right.occurredAt).getTime() -
          new Date(left.occurredAt).getTime(),
      );
  }, [accountFilter, categoryFilter, period, transactions]);

  return (
    <SafeAreaView className="flex-1 bg-slate-950" edges={["top"]}>
      <ScrollView
        className="flex-1"
        contentContainerClassName="px-5 pb-28 pt-4"
      >
        <Text className="text-xs font-semibold uppercase tracking-[2px] text-emerald-300">
          Histórico
        </Text>
        <Text className="mb-5 mt-1 text-3xl font-bold text-white">
          Transações
        </Text>
        <ScrollView className="mb-4" horizontal showsHorizontalScrollIndicator={false}>
          <View className="flex-row gap-2">
            {periods.map((option) => (
              <Pressable
                className={`rounded-full border px-4 py-2 ${
                  period === option.days
                    ? "border-emerald-400 bg-emerald-400/10"
                    : "border-slate-700 bg-slate-900"
                }`}
                key={option.days}
                onPress={() => setPeriod(option.days)}
              >
                <Text
                  className={`text-xs font-semibold ${
                    period === option.days ? "text-emerald-200" : "text-slate-400"
                  }`}
                >
                  {option.label}
                </Text>
              </Pressable>
            ))}
          </View>
        </ScrollView>
        <ScrollView className="mb-4" horizontal showsHorizontalScrollIndicator={false}>
          <View className="flex-row gap-2">
            <FilterChip
              active={!accountFilter}
              label="Todas as contas"
              onPress={() => setAccountFilter(null)}
            />
            {accounts.map((account) => (
              <FilterChip
                active={accountFilter === account.id}
                key={account.id}
                label={account.name}
                onPress={() =>
                  setAccountFilter(
                    accountFilter === account.id ? null : account.id,
                  )
                }
              />
            ))}
          </View>
        </ScrollView>
        <ScrollView className="mb-5" horizontal showsHorizontalScrollIndicator={false}>
          <View className="flex-row gap-2">
            <FilterChip
              active={!categoryFilter}
              label="Todas"
              onPress={() => setCategoryFilter(null)}
            />
            {categories.map((category) => (
              <FilterChip
                active={categoryFilter === category}
                key={category}
                label={categoryNames[category]!}
                onPress={() =>
                  setCategoryFilter(categoryFilter === category ? null : category)
                }
              />
            ))}
          </View>
        </ScrollView>
        <Text className="mb-3 text-xs text-slate-500">
          {filtered.length} movimentações · deslize para a esquerda para ações
        </Text>
        {isLoading ? (
          <ActivityIndicator color="#34d399" />
        ) : error ? (
          <Text className="text-rose-200">{error.message}</Text>
        ) : filtered.length ? (
          filtered.map((transaction) => (
            <TransactionRow
              accountName={
                accounts.find((account) => account.id === transaction.accountId)
                  ?.name ?? "Conta"
              }
              key={transaction.id}
              onCategorize={() => {
                const currentIndex = categories.indexOf(
                  transaction.categoryId ?? "",
                );
                setTransactionCategory(
                  transaction.id,
                  categories[(currentIndex + 1) % categories.length]!,
                );
              }}
              onHide={() => hideTransaction(transaction.id)}
              transaction={transaction}
            />
          ))
        ) : (
          <Text className="py-8 text-center text-sm text-slate-500">
            Nenhuma movimentação neste período.
          </Text>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function FilterChip({
  active,
  label,
  onPress,
}: {
  active: boolean;
  label: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      className={`rounded-full border px-3 py-2 ${
        active
          ? "border-emerald-400 bg-emerald-400/10"
          : "border-slate-700 bg-slate-900"
      }`}
      onPress={onPress}
    >
      <Text
        className={`text-[11px] font-medium ${
          active ? "text-emerald-200" : "text-slate-400"
        }`}
        numberOfLines={1}
      >
        {label}
      </Text>
    </Pressable>
  );
}
