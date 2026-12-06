"use client";

import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Card } from "@/components/ui/card";
import {
  categoryColors,
  categoryLabel,
} from "@/components/finance-data";
import { formatCompactCurrency, formatCurrency } from "@/lib/format";

interface ChartPoint {
  label: string;
  value?: number;
  income?: number;
  expense?: number;
}

interface CategoryPoint {
  categoryId: string;
  value: number;
}

function ChartHeader({
  title,
  subtitle,
  trailing,
}: {
  title: string;
  subtitle: string;
  trailing?: string;
}) {
  return (
    <div className="mb-5 flex items-start justify-between gap-3">
      <div>
        <h2 className="text-sm font-semibold text-slate-100">{title}</h2>
        <p className="mt-1 text-xs text-slate-500">{subtitle}</p>
      </div>
      {trailing && (
        <span className="rounded-lg border border-slate-800 bg-slate-950/60 px-2.5 py-1 text-[10px] text-slate-400">
          {trailing}
        </span>
      )}
    </div>
  );
}

const axisStyle = { fill: "#64748b", fontSize: 10 };
const gridStyle = { stroke: "#263244", strokeDasharray: "4 6" };

export function WealthChart({ data }: { data: ChartPoint[] }) {
  return (
    <Card className="p-5 sm:p-6">
      <ChartHeader
        title="Evolução patrimonial"
        subtitle="Variação do saldo consolidado ao longo do período"
        trailing="30 dias"
      />
      <div className="h-[245px] w-full">
        <ResponsiveContainer height="100%" width="100%">
          <AreaChart data={data} margin={{ top: 8, right: 6, bottom: 0, left: -14 }}>
            <defs>
              <linearGradient id="wealthFill" x1="0" x2="0" y1="0" y2="1">
                <stop offset="0%" stopColor="#34d399" stopOpacity={0.24} />
                <stop offset="95%" stopColor="#34d399" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} {...gridStyle} />
            <XAxis axisLine={false} dataKey="label" tick={axisStyle} tickLine={false} />
            <YAxis
              axisLine={false}
              tick={axisStyle}
              tickFormatter={formatCompactCurrency}
              tickLine={false}
              width={55}
            />
            <Tooltip
              contentStyle={{
                background: "#101927",
                border: "1px solid #293649",
                borderRadius: 12,
                fontSize: 12,
              }}
              formatter={(value) => [formatCurrency(Number(value)), "Patrimônio"]}
              labelStyle={{ color: "#94a3b8", marginBottom: 4 }}
            />
            <Area
              activeDot={{ r: 4, fill: "#6ee7b7", stroke: "#0f172a", strokeWidth: 3 }}
              dataKey="value"
              fill="url(#wealthFill)"
              stroke="#6ee7b7"
              strokeWidth={2}
              type="monotone"
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </Card>
  );
}

export function CashFlowChart({ data }: { data: ChartPoint[] }) {
  return (
    <Card className="p-5 sm:p-6">
      <ChartHeader
        title="Fluxo de caixa"
        subtitle="Receitas e despesas mês a mês"
        trailing="6 meses"
      />
      <div className="mb-3 flex gap-4 text-[11px] text-slate-400">
        <span className="flex items-center gap-2">
          <i className="size-2 rounded-full bg-emerald-400" /> Receitas
        </span>
        <span className="flex items-center gap-2">
          <i className="size-2 rounded-full bg-indigo-400" /> Despesas
        </span>
      </div>
      <div className="h-[230px] w-full">
        <ResponsiveContainer height="100%" width="100%">
          <BarChart data={data} margin={{ top: 8, right: 5, bottom: 0, left: -14 }}>
            <CartesianGrid vertical={false} {...gridStyle} />
            <XAxis axisLine={false} dataKey="label" tick={axisStyle} tickLine={false} />
            <YAxis
              axisLine={false}
              tick={axisStyle}
              tickFormatter={formatCompactCurrency}
              tickLine={false}
              width={55}
            />
            <Tooltip
              contentStyle={{
                background: "#101927",
                border: "1px solid #293649",
                borderRadius: 12,
                fontSize: 12,
              }}
              formatter={(value, name) => [
                formatCurrency(Number(value)),
                name === "income" ? "Receitas" : "Despesas",
              ]}
            />
            <Bar dataKey="income" fill="#34d399" radius={[4, 4, 0, 0]} />
            <Bar dataKey="expense" fill="#818cf8" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </Card>
  );
}

export function CategoryChart({
  data,
  total,
}: {
  data: CategoryPoint[];
  total: number;
}) {
  const colors = data.map(
    (item) => categoryColors[item.categoryId] ?? "#64748b",
  );
  return (
    <Card className="p-5 sm:p-6">
      <ChartHeader
        title="Despesas por categoria"
        subtitle="Distribuição dos seus gastos"
        trailing="Este mês"
      />
      <div className="relative mx-auto h-[190px] max-w-[250px]">
        <ResponsiveContainer height="100%" width="100%">
          <PieChart>
            <Pie
              data={data}
              dataKey="value"
              cx="50%"
              cy="50%"
              innerRadius={58}
              outerRadius={83}
              paddingAngle={3}
              stroke="none"
            >
              {data.map((entry, index) => (
                <Cell fill={colors[index]} key={entry.categoryId} />
              ))}
            </Pie>
            <Tooltip
              contentStyle={{
                background: "#101927",
                border: "1px solid #293649",
                borderRadius: 12,
                fontSize: 12,
              }}
              formatter={(value) => [formatCurrency(Number(value)), "Despesas"]}
            />
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-[10px] text-slate-500">Total</span>
          <strong className="mt-1 text-sm font-semibold text-white">
            {formatCompactCurrency(total)}
          </strong>
        </div>
      </div>
      <div className="mt-4 space-y-3">
        {data.slice(0, 4).map((item, index) => (
          <div
            className="flex items-center justify-between gap-3 text-xs"
            key={item.categoryId}
          >
            <span className="flex min-w-0 items-center gap-2 text-slate-400">
              <i
                className="size-2 shrink-0 rounded-full"
                style={{ backgroundColor: colors[index] }}
              />
              <span className="truncate">{categoryLabel(item.categoryId)}</span>
            </span>
            <span className="font-medium text-slate-200">
              {total > 0 ? Math.round((item.value / total) * 100) : 0}%
            </span>
          </div>
        ))}
      </div>
    </Card>
  );
}
