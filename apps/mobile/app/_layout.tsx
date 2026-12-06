"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { DarkTheme, Stack, ThemeProvider } from "expo-router";
import { useState } from "react";
import "react-native-reanimated";
import { SafeAreaProvider } from "react-native-safe-area-context";
import "../global.css";
import { FinanceDataProvider } from "@/providers/finance-provider";

export {
  ErrorBoundary,
} from "expo-router";

export default function RootLayout() {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: { staleTime: 30_000, retry: 1 },
        },
      }),
  );

  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        <FinanceDataProvider>
          <ThemeProvider value={DarkTheme}>
            <Stack screenOptions={{ contentStyle: { backgroundColor: "#020617" } }}>
              <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
            </Stack>
          </ThemeProvider>
        </FinanceDataProvider>
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}
