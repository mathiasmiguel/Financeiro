"use client";

import type {
  OpenFinanceAccount,
  OpenFinanceTransaction,
  OpenFinanceTransactionType,
} from "@financeiro/core/services/open-finance";
import { useState } from "react";
import { Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { useFinanceData } from "@/providers/finance-provider";

const availableCategories = [
  ["alimentacao", "Alimentação"],
  ["transporte", "Transporte"],
  ["moradia", "Moradia"],
  ["lazer", "Lazer"],
  ["saude", "Saúde"],
  ["assinaturas", "Assinaturas"],
] as const;

export function QuickAddForm({
  onCancel,
  onSave,
}: {
  onCancel: () => void;
  onSave: (transaction: OpenFinanceTransaction) => void;
}) {
  const { accounts } = useFinanceData();
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [type, setType] = useState<OpenFinanceTransactionType>("EXPENSE");
  const [accountId, setAccountId] = useState("");
  const [categoryId, setCategoryId] = useState("alimentacao");
  const [message, setMessage] = useState("");

  function submit() {
    const parsedAmount = Number(amount.replace(",", "."));
    if (
      !description.trim() ||
      !accountId ||
      !Number.isFinite(parsedAmount) ||
      parsedAmount <= 0
    ) {
      setMessage("Informe descrição, conta e um valor válido.");
      return;
    }

    const account: OpenFinanceAccount | undefined = accounts.find(
      (candidate) => candidate.id === accountId,
    );
    if (!account) {
      setMessage("Selecione uma conta válida.");
      return;
    }
    onSave({
      id: `mobile-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      accountId,
      description: description.trim(),
      amount: Math.round(parsedAmount * 100) / 100,
      type,
      categoryId,
      occurredAt: new Date().toISOString(),
      currency: account.currency || "BRL",
    });
  }

  return (
    <View className="gap-4">
      <View className="flex-row gap-2">
        {(
          [
            ["EXPENSE", "Despesa"],
            ["INCOME", "Receita"],
          ] as const
        ).map(([value, label]) => (
          <Pressable
            className={`flex-1 items-center rounded-xl border py-3 ${
              type === value
                ? "border-emerald-400 bg-emerald-400/10"
                : "border-slate-700 bg-slate-950"
            }`}
            key={value}
            onPress={() => setType(value)}
          >
            <Text
              className={
                type === value ? "font-semibold text-emerald-200" : "text-slate-400"
              }
            >
              {label}
            </Text>
          </Pressable>
        ))}
      </View>
      <TextInput
        className="rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-white"
        onChangeText={setDescription}
        placeholder="Descrição"
        placeholderTextColor="#64748b"
        value={description}
      />
      <TextInput
        className="rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-white"
        keyboardType="decimal-pad"
        onChangeText={setAmount}
        placeholder="Valor em R$"
        placeholderTextColor="#64748b"
        value={amount}
      />
      <Text className="text-xs font-semibold text-slate-400">Conta</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <View className="flex-row gap-2">
          {accounts.map((account) => (
            <Pressable
              className={`rounded-full border px-3 py-2 ${
                accountId === account.id
                  ? "border-emerald-400 bg-emerald-400/10"
                  : "border-slate-700"
              }`}
              key={account.id}
              onPress={() => setAccountId(account.id)}
            >
              <Text className="text-xs text-slate-200">{account.name}</Text>
            </Pressable>
          ))}
        </View>
      </ScrollView>
      <Text className="text-xs font-semibold text-slate-400">Categoria</Text>
      <View className="flex-row flex-wrap gap-2">
        {availableCategories.map(([id, label]) => (
          <Pressable
            className={`rounded-full border px-3 py-2 ${
              categoryId === id
                ? "border-indigo-300 bg-indigo-400/10"
                : "border-slate-700"
            }`}
            key={id}
            onPress={() => setCategoryId(id)}
          >
            <Text className="text-xs text-slate-200">{label}</Text>
          </Pressable>
        ))}
      </View>
      {message ? <Text className="text-xs text-rose-300">{message}</Text> : null}
      <View className="mt-1 flex-row gap-3">
        <Pressable
          className="flex-1 items-center rounded-xl border border-slate-700 py-3"
          onPress={onCancel}
        >
          <Text className="font-semibold text-slate-300">Cancelar</Text>
        </Pressable>
        <Pressable
          className="flex-1 items-center rounded-xl bg-emerald-400 py-3"
          onPress={submit}
        >
          <Text className="font-bold text-emerald-950">Salvar</Text>
        </Pressable>
      </View>
    </View>
  );
}
