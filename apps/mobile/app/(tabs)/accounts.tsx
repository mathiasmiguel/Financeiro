"use client";

import { ActivityIndicator, Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFinanceData } from "@/providers/finance-provider";
import { formatCurrency } from "@/utils/format";

const statusNames: Record<string, string> = {
  UPDATED: "Conectada",
  LOGIN_ERROR: "Erro de acesso",
  WAITING_USER_INPUT: "Ação necessária",
  OUTDATED: "Atualização necessária",
  ERROR: "Erro",
  PENDING: "Sincronizando",
};

const statusColors: Record<string, string> = {
  UPDATED: "text-emerald-300",
  LOGIN_ERROR: "text-rose-300",
  WAITING_USER_INPUT: "text-amber-300",
  OUTDATED: "text-amber-300",
  ERROR: "text-rose-300",
  PENDING: "text-sky-300",
};

export default function AccountsScreen() {
  const { accounts, items, isLoading, sync, isSyncing, error } = useFinanceData();

  return (
    <SafeAreaView className="flex-1 bg-slate-950" edges={["top"]}>
      <ScrollView
        className="flex-1"
        contentContainerClassName="gap-5 px-5 pb-28 pt-4"
      >
        <View>
          <Text className="text-xs font-semibold uppercase tracking-[2px] text-emerald-300">
            Open Finance
          </Text>
          <Text className="mt-1 text-3xl font-bold text-white">Contas</Text>
        </View>
        <View className="rounded-2xl border border-sky-900/70 bg-sky-950/30 p-4">
          <Text className="font-semibold text-sky-100">Modo de demonstração</Text>
          <Text className="mt-1 text-xs leading-5 text-sky-100/60">
            Contas e movimentações são dados fictícios gerados pelo provedor Mock
            compartilhado de packages/core.
          </Text>
        </View>
        <Pressable
          accessibilityRole="button"
          className={`items-center rounded-2xl px-4 py-4 ${
            isSyncing ? "bg-emerald-400/50" : "bg-emerald-400"
          }`}
          disabled={isSyncing}
          onPress={sync}
        >
          {isSyncing ? (
            <ActivityIndicator color="#052e26" />
          ) : (
            <Text className="font-bold text-emerald-950">
              Simular sincronização Open Finance
            </Text>
          )}
        </Pressable>
        {error && <Text className="text-sm text-rose-300">{error.message}</Text>}
        {isLoading ? (
          <ActivityIndicator color="#34d399" />
        ) : (
          <>
            <Text className="-mb-2 text-base font-semibold text-white">
              Instituições conectadas
            </Text>
            {items.map((item) => (
              <View
                className="flex-row items-center justify-between rounded-2xl border border-slate-800 bg-slate-900 p-4"
                key={item.id}
              >
                <View>
                  <Text className="font-semibold text-slate-100">
                    {item.connectorName}
                  </Text>
                  <Text className="mt-1 text-xs text-slate-500">
                    Atualizado em{" "}
                    {new Date(item.updatedAt).toLocaleDateString("pt-BR")}
                  </Text>
                </View>
                <Text
                  className={`text-xs font-semibold ${
                    statusColors[item.status] ?? "text-slate-400"
                  }`}
                >
                  {statusNames[item.status] ?? item.status}
                </Text>
              </View>
            ))}
            <Text className="mt-1 text-base font-semibold text-white">
              Contas e cartões
            </Text>
            {accounts.map((account) => {
              const isCard = account.type === "CREDIT_CARD";
              return (
                <View
                  className="rounded-2xl border border-slate-800 bg-slate-900 p-4"
                  key={account.id}
                >
                  <View className="flex-row items-start justify-between gap-3">
                    <View className="flex-1">
                      <Text className="font-semibold text-slate-100">
                        {account.name}
                      </Text>
                      <Text className="mt-1 text-xs text-slate-500">
                        {account.institution} ·{" "}
                        {isCard ? "Cartão de crédito" : "Conta bancária"}
                      </Text>
                    </View>
                    <Text className="font-bold text-white">
                      {formatCurrency(account.balance)}
                    </Text>
                  </View>
                  {isCard && (
                    <View className="mt-4 border-t border-slate-800 pt-3">
                      <View className="flex-row justify-between">
                        <Text className="text-xs text-slate-500">
                          Limite utilizado
                        </Text>
                        <Text className="text-xs text-slate-300">
                          {formatCurrency(account.balance)}
                        </Text>
                      </View>
                      <View className="mt-2 flex-row justify-between">
                        <Text className="text-xs text-slate-500">
                          Limite total
                        </Text>
                        <Text className="text-xs text-slate-300">
                          {formatCurrency(account.creditLimit ?? 0)}
                        </Text>
                      </View>
                      <View className="mt-2 flex-row justify-between">
                        <Text className="text-xs text-slate-500">
                          Limite disponível
                        </Text>
                        <Text className="text-xs font-semibold text-emerald-300">
                          {formatCurrency(account.availableCreditLimit ?? 0)}
                        </Text>
                      </View>
                    </View>
                  )}
                </View>
              );
            })}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
