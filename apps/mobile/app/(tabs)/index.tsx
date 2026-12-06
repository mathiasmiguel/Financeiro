"use client";

import { ActivityIndicator, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { CategoryDonut } from "@/components/category-donut";
import { MetricCard } from "@/components/metric-card";
import { useFinanceData } from "@/providers/finance-provider";
import { formatCurrency } from "@/utils/format";

export default function SummaryScreen() {
  const { accounts, transactions, isLoading, error } = useFinanceData();
  const assets = accounts
    .filter((account) => account.type !== "CREDIT_CARD")
    .reduce((sum, account) => sum + account.balance, 0);
  const cardBalance = accounts
    .filter((account) => account.type === "CREDIT_CARD")
    .reduce((sum, account) => sum + account.balance, 0);
  const monthStart = new Date();
  monthStart.setDate(1);
  monthStart.setHours(0, 0, 0, 0);
  const monthTransactions = transactions.filter(
    (transaction) => new Date(transaction.occurredAt) >= monthStart,
  );
  const income = monthTransactions
    .filter((transaction) => transaction.type === "INCOME")
    .reduce((sum, transaction) => sum + transaction.amount, 0);
  const expenses = monthTransactions
    .filter((transaction) => transaction.type === "EXPENSE")
    .reduce((sum, transaction) => sum + transaction.amount, 0);

  return (
    <SafeAreaView className="flex-1 bg-slate-950" edges={["top"]}>
      <ScrollView
        className="flex-1"
        contentContainerClassName="gap-5 px-5 pb-28 pt-4"
      >
        <View className="gap-1">
          <Text className="text-xs font-semibold uppercase tracking-[2px] text-emerald-300">
            Financeiro pessoal
          </Text>
          <Text className="text-3xl font-bold text-white">Resumo</Text>
        </View>
        {isLoading ? (
          <ActivityIndicator color="#34d399" size="large" />
        ) : error ? (
          <View className="rounded-2xl border border-rose-900 bg-rose-950/40 p-4">
            <Text className="text-sm text-rose-200">{error.message}</Text>
          </View>
        ) : (
          <>
            <View className="rounded-3xl border border-emerald-900/70 bg-emerald-950/40 p-5">
              <Text className="text-sm text-emerald-100/70">
                Patrimônio líquido
              </Text>
              <Text className="mt-2 text-3xl font-bold text-white">
                {formatCurrency(assets - cardBalance)}
              </Text>
              <Text className="mt-2 text-xs text-emerald-100/60">
                Saldo em contas menos faturas de cartão
              </Text>
            </View>
            <View className="flex-row gap-3">
              <MetricCard
                label="Receitas do mês"
                value={formatCurrency(income)}
                tone="positive"
              />
              <MetricCard
                label="Despesas do mês"
                value={formatCurrency(expenses)}
                tone="negative"
              />
            </View>
            <View className="rounded-3xl border border-slate-800 bg-slate-900 p-5">
              <Text className="text-base font-semibold text-white">
                Gastos por categoria
              </Text>
              <Text className="mt-1 text-xs text-slate-400">
                Distribuição das despesas deste mês
              </Text>
              <CategoryDonut transactions={monthTransactions} />
            </View>
            <View className="gap-3">
              <Text className="text-base font-semibold text-white">
                Saldos das contas
              </Text>
              {accounts.map((account) => (
                <View
                  className="flex-row items-center justify-between rounded-2xl border border-slate-800 bg-slate-900 px-4 py-3"
                  key={account.id}
                >
                  <View className="min-w-0 flex-1">
                    <Text className="font-medium text-slate-100">
                      {account.name}
                    </Text>
                    <Text className="mt-1 text-xs text-slate-500">
                      {account.institution}
                    </Text>
                  </View>
                  <Text className="ml-3 font-semibold text-white">
                    {formatCurrency(account.balance)}
                  </Text>
                </View>
              ))}
            </View>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
