import type { OpenFinanceTransaction } from "@financeiro/core/services/open-finance";
import { Path, Svg } from "react-native-svg";
import { Text, View } from "react-native";
import { formatCurrency } from "@/utils/format";

const colors: Record<string, string> = {
  alimentacao: "#34d399",
  assinaturas: "#818cf8",
  lazer: "#fbbf24",
  moradia: "#f472b6",
  saude: "#fb7185",
  transporte: "#a78bfa",
  outros: "#64748b",
};

const labels: Record<string, string> = {
  alimentacao: "Alimentação",
  assinaturas: "Assinaturas",
  lazer: "Lazer",
  moradia: "Moradia",
  saude: "Saúde",
  transporte: "Transporte",
  outros: "Outros",
};

function arcPath(start: number, end: number, radius = 72): string {
  const center = 90;
  const point = (angle: number) => {
    const radians = ((angle - 90) * Math.PI) / 180;
    return {
      x: center + radius * Math.cos(radians),
      y: center + radius * Math.sin(radians),
    };
  };
  const from = point(start);
  const to = point(end);
  const largeArc = end - start > 180 ? 1 : 0;
  return `M ${from.x} ${from.y} A ${radius} ${radius} 0 ${largeArc} 1 ${to.x} ${to.y}`;
}

export function CategoryDonut({
  transactions,
}: {
  transactions: OpenFinanceTransaction[];
}) {
  const totals = new Map<string, number>();
  for (const transaction of transactions) {
    if (transaction.type !== "EXPENSE") continue;
    const category = transaction.categoryId ?? "outros";
    totals.set(category, (totals.get(category) ?? 0) + transaction.amount);
  }
  const data = [...totals.entries()].sort((left, right) => right[1] - left[1]);
  const total = data.reduce((sum, [, amount]) => sum + amount, 0);
  let currentAngle = 0;

  return (
    <View className="mt-4 flex-row items-center gap-3">
      <View>
        <Svg height={180} width={180} viewBox="0 0 180 180">
          {total > 0 &&
            data.map(([category, amount]) => {
              const start = currentAngle;
              currentAngle += (amount / total) * 359.9;
              return (
                <Path
                  d={arcPath(start, currentAngle)}
                  key={category}
                  stroke={colors[category] ?? colors.outros}
                  strokeLinecap="butt"
                  strokeWidth={22}
                  fill="none"
                />
              );
            })}
        </Svg>
        <View className="absolute inset-0 items-center justify-center">
          <Text className="text-[10px] text-slate-500">Total</Text>
          <Text className="text-xs font-bold text-white" numberOfLines={1}>
            {formatCurrency(total)}
          </Text>
        </View>
      </View>
      <View className="min-w-0 flex-1 gap-2">
        {data.slice(0, 5).map(([category, amount]) => (
          <View className="flex-row items-center gap-2" key={category}>
            <View
              className="h-2 w-2 rounded-full"
              style={{ backgroundColor: colors[category] ?? colors.outros }}
            />
            <Text className="min-w-0 flex-1 text-[10px] text-slate-400" numberOfLines={1}>
              {labels[category] ?? "Outros"}
            </Text>
            <Text className="text-[10px] font-semibold text-slate-200">
              {total > 0 ? Math.round((amount / total) * 100) : 0}%
            </Text>
          </View>
        ))}
        {!data.length && (
          <Text className="text-xs text-slate-500">
            Sem despesas no período.
          </Text>
        )}
      </View>
    </View>
  );
}
