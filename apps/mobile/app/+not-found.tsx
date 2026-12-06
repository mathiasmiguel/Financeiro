import { Link, Stack } from "expo-router";
import { Text, View } from "react-native";

export default function NotFoundScreen() {
  return (
    <>
      <Stack.Screen options={{ title: "Página não encontrada" }} />
      <View className="flex-1 items-center justify-center bg-slate-950 p-5">
        <Text className="text-xl font-bold text-white">
          Esta página não existe.
        </Text>
        <Link className="mt-4 text-emerald-300" href="/">
          Voltar ao resumo
        </Link>
      </View>
    </>
  );
}
