import { Text, View } from "react-native";

export function MetricCard({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone: "positive" | "negative";
}) {
  return (
    <View className="min-w-0 flex-1 rounded-2xl border border-slate-800 bg-slate-900 p-4">
      <Text className="text-xs text-slate-400">{label}</Text>
      <Text
        className={`mt-2 text-base font-bold ${
          tone === "positive" ? "text-emerald-300" : "text-rose-300"
        }`}
        numberOfLines={1}
        adjustsFontSizeToFit
      >
        {value}
      </Text>
    </View>
  );
}
