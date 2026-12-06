"use client";

import { Tabs } from "expo-router";
import { useState } from "react";
import { Modal, Pressable, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { House, Landmark, Plus, ReceiptText } from "lucide-react-native";
import { QuickAddForm } from "@/components/quick-add-form";
import { useFinanceData } from "@/providers/finance-provider";

export default function TabLayout() {
  const [isAdding, setIsAdding] = useState(false);
  const { addTransaction } = useFinanceData();

  return (
    <View className="flex-1 bg-slate-950">
      <Tabs
        screenOptions={{
          headerShown: false,
          tabBarActiveTintColor: "#34d399",
          tabBarInactiveTintColor: "#64748b",
          tabBarStyle: {
            backgroundColor: "#0f172a",
            borderTopColor: "#1e293b",
            height: 68,
            paddingBottom: 8,
            paddingTop: 8,
          },
          tabBarLabelStyle: { fontSize: 11, fontWeight: "600" },
        }}
      >
        <Tabs.Screen
          name="index"
          options={{
            title: "Resumo",
            tabBarIcon: ({ color, size }) => <House color={color} size={size} />,
          }}
        />
        <Tabs.Screen
          name="transactions"
          options={{
            title: "Transações",
            tabBarIcon: ({ color, size }) => (
              <ReceiptText color={color} size={size} />
            ),
          }}
        />
        <Tabs.Screen
          name="accounts"
          options={{
            title: "Contas",
            tabBarIcon: ({ color, size }) => (
              <Landmark color={color} size={size} />
            ),
          }}
        />
      </Tabs>
      <Pressable
        accessibilityLabel="Adicionar lançamento"
        accessibilityRole="button"
        className="absolute bottom-24 right-5 h-14 w-14 items-center justify-center rounded-full bg-emerald-400 shadow-lg"
        onPress={() => setIsAdding(true)}
      >
        <Plus color="#052e26" size={26} strokeWidth={2.5} />
      </Pressable>
      <Modal
        animationType="slide"
        onRequestClose={() => setIsAdding(false)}
        transparent
        visible={isAdding}
      >
        <SafeAreaView className="flex-1 justify-end bg-black/60">
          <View className="rounded-t-3xl border border-slate-800 bg-slate-900 p-5">
            <View className="mb-5 flex-row items-center justify-between">
              <Text className="text-xl font-bold text-white">
                Novo lançamento
              </Text>
              <Pressable
                accessibilityRole="button"
                onPress={() => setIsAdding(false)}
              >
                <Text className="px-2 py-1 text-slate-400">Fechar</Text>
              </Pressable>
            </View>
            <QuickAddForm
              onCancel={() => setIsAdding(false)}
              onSave={(transaction) => {
                addTransaction(transaction);
                setIsAdding(false);
              }}
            />
          </View>
        </SafeAreaView>
      </Modal>
    </View>
  );
}
