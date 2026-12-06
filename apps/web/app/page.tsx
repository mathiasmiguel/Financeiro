"use client";

import Link from "next/link";
import { ArrowDownLeft, ArrowUpRight, CircleHelp, Info, Wallet } from "lucide-react";
import { useMemo } from "react";
import {
  CashFlowChart,
  CategoryChart,
  WealthChart,
} from "@/components/dashboard-charts";
import { PageHeading, QuickActionLinks } from "@/components/app-shell";
import { useFinanceData } from "@/components/finance-data";
import { TransactionsTable } from "@/components/transactions-table";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { formatCurrency } from "@/lib/format";
import { cn } from "@/lib/utils";

function sum(values: number[]) {
  return values.reduce((total, value) => total + value, 0);
}

function isSameMonth(value: string, date = new Date()) {
  const occurred = new Date(value);
  return (
    occurred.getMonth() === date.getMonth() &&
    occurred.getFullYear() === date.getFullYear()
  );
}

function getChartData(
  transactions: ReturnType<typeof useFinanceData>["transactions"],
  currentAssets: number,
) {
  const now = new Date();
  const daily: Array<{ label: string; value: number }> = [];
  let running = currentAssets;
  const today = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()),
  );
  for (let offset = 0; offset < 30; offset += 1) {
    const date = new Date(today.getTime() - offset * 86_400_000);
    const key = date.toISOString().slice(0, 10);
    const label = new Intl.DateTimeFormat("pt-BR", {
      day: "2-digit",
      timeZone: "UTC",
    }).format(date);
    const dayTransactions = transactions.filter(
      (transaction) => transaction.occurredAt.slice(0, 10) === key,
    );
    daily.push({ label, value: running });
    let netFlow = 0;
    for (const transaction of dayTransactions) {
      netFlow += transaction.type === "INCOME" ? transaction.amount : 0;
      netFlow -= transaction.type === "EXPENSE" ? transaction.amount : 0;
    }
    running -= netFlow;
  }
  daily.reverse();

  const monthly: Array<{ label: string; income: number; expense: number }> = [];
  for (let offset = 5; offset >= 0; offset -= 1) {
    const monthStart = new Date(now.getFullYear(), now.getMonth() - offset, 1);
    const label = new Intl.DateTimeFormat("pt-BR", { month: "short" })
      .format(monthStart)
      .replace(".", "");
    const monthTransactions = transactions.filter((transaction) => {
      const occurred = new Date(transaction.occurredAt);
      return (
        occurred.getMonth() === monthStart.getMonth() &&
        occurred.getFullYear() === monthStart.getFullYear()
      );
    });
    monthly.push({
      label,
      income: sum(
        monthTransactions
          .filter((transaction) => transaction.type === "INCOME")
          .map((transaction) => transaction.amount),
      ),
      expense: sum(
        monthTransactions
          .filter((transaction) => transaction.type === "EXPENSE")
          .map((transaction) => transaction.amount),
      ),
    });
  }

  const categoryMap = new Map<string, number>();
  for (const transaction of transactions) {
    if (transaction.type !== "EXPENSE" || !isSameMonth(transaction.occurredAt)) {
      continue;
    }
    const category = transaction.categoryId ?? "outros";
    categoryMap.set(category, (categoryMap.get(category) ?? 0) + transaction.amount);
  }
  const categories = [...categoryMap.entries()]
    .map(([categoryId, value]) => ({ categoryId, value }))
    .sort((left, right) => right.value - left.value);

  return { daily, monthly, categories };
}

function MetricCard({
  label,
  value,
  caption,
  icon: Icon,
  accent,
}: {
  label: string;
  value: string;
  caption: string;
  icon: typeof Wallet;
  accent: "emerald" | "indigo" | "sky" | "amber";
}) {
  const color: Record<typeof accent, string> = {
    emerald: "bg-emerald-400/10 text-emerald-300",
    indigo: "bg-indigo-400/10 text-indigo-300",
    sky: "bg-sky-400/10 text-sky-300",
    amber: "bg-amber-400/10 text-amber-300",
  };
  return (
    <Card className="p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-slate-400">{label}</p>
          <p className="mt-3 text-[22px] font-semibold tracking-tight text-white tabular-nums">
            {value}
          </p>
        </div>
        <span className={cn("grid size-9 place-items-center rounded-xl", color[accent])}>
          <Icon size={17} />
        </span>
      </div>
      <p className="mt-3 text-[10px] text-slate-500">{caption}</p>
    </Card>
  );
}

export default function DashboardPage() {
  const { accounts, transactions, isLoading, error } = useFinanceData();
  const data = useMemo(() => {
    const assets = sum(
      accounts
        .filter((account) => account.type !== "CREDIT_CARD")
        .map((account) => account.balance),
    );
    const liabilities = sum(
      accounts
        .filter((account) => account.type === "CREDIT_CARD")
        .map((account) => account.balance),
    );
    const monthTransactions = transactions.filter((transaction) =>
      isSameMonth(transaction.occurredAt),
    );
    const income = sum(
      monthTransactions
        .filter((transaction) => transaction.type === "INCOME")
        .map((transaction) => transaction.amount),
    );
    const expense = sum(
      monthTransactions
        .filter((transaction) => transaction.type === "EXPENSE")
        .map((transaction) => transaction.amount),
    );
    return {
      assets,
      liabilities,
      netWorth: assets - liabilities,
      income,
      expense,
      charts: getChartData(transactions, assets - liabilities),
    };
  }, [accounts, transactions]);

  const currentDate = new Intl.DateTimeFormat("pt-BR", {
    month: "long",
    year: "numeric",
  }).format(new Date());
  const monthNet = data.income - data.expense;

  return (
    <>
      <PageHeading
        action={<QuickActionLinks />}
        description={`Aqui está o resumo das suas finanças em ${currentDate}.`}
        eyebrow="Resumo financeiro"
        title="Visão geral"
      />

      {error && (
        <Card className="mb-6 flex items-center justify-between border-rose-900/70 bg-rose-950/30 p-4">
          <p className="text-sm text-rose-200">{error.message}</p>
          <Button onClick={() => window.location.reload()} variant="outline">
            Recarregar
          </Button>
        </Card>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          accent="emerald"
          caption="Em contas e investimentos"
          icon={Wallet}
          label="Saldo total"
          value={isLoading ? "—" : formatCurrency(data.assets)}
        />
        <MetricCard
          accent="indigo"
          caption={`${accounts.filter((account) => account.type === "CREDIT_CARD").length} cartão(ões) considerado(s)`}
          icon={CircleHelp}
          label="Patrimônio líquido"
          value={isLoading ? "—" : formatCurrency(data.netWorth)}
        />
        <MetricCard
          accent="sky"
          caption="Entradas registradas neste mês"
          icon={ArrowDownLeft}
          label="Receitas do mês"
          value={isLoading ? "—" : formatCurrency(data.income)}
        />
        <MetricCard
          accent="amber"
          caption="Saídas registradas neste mês"
          icon={ArrowUpRight}
          label="Despesas do mês"
          value={isLoading ? "—" : formatCurrency(data.expense)}
        />
      </div>

      <div className="mt-5 grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1.8fr)_minmax(300px,0.9fr)]">
        <WealthChart data={data.charts.daily} />
        <CategoryChart data={data.charts.categories} total={data.expense} />
      </div>

      <div className="mt-5 grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1.8fr)_minmax(300px,0.9fr)]">
        <CashFlowChart data={data.charts.monthly} />
        <Card className="p-5 sm:p-6">
          <div className="mb-5 flex items-start justify-between">
            <div>
              <h2 className="text-sm font-semibold text-slate-100">
                Fechamento projetado
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Estimativa com base nos lançamentos do mês
              </p>
            </div>
            <span className="grid size-9 place-items-center rounded-xl bg-emerald-400/10 text-emerald-300">
              <Info size={17} />
            </span>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
            <p className="text-xs text-slate-500">Saldo projetado no fim do mês</p>
            <p className="mt-2 text-[26px] font-semibold tracking-tight text-white">
              {formatCurrency(data.netWorth + monthNet)}
            </p>
            <div className="mt-4 flex items-center justify-between border-t border-slate-800 pt-3 text-xs">
              <span className="text-slate-500">Resultado parcial</span>
              <span className={monthNet >= 0 ? "text-emerald-300" : "text-rose-300"}>
                {monthNet >= 0 ? "+" : "−"}
                {formatCurrency(Math.abs(monthNet))}
              </span>
            </div>
          </div>
          <p className="mt-4 text-[11px] leading-5 text-slate-500">
            Projeção simplificada; não considera lançamentos futuros recorrentes.
          </p>
          <Link
            className="mt-4 inline-flex text-xs font-semibold text-emerald-300 hover:text-emerald-200"
            href="/transactions"
          >
            Ver todas as transações <span className="ml-1">→</span>
          </Link>
        </Card>
      </div>

      <Card className="mt-5 overflow-hidden">
        <div className="flex items-center justify-between px-5 py-5 sm:px-6">
          <div>
            <h2 className="text-sm font-semibold text-slate-100">
              Transações recentes
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Últimas movimentações das suas contas
            </p>
          </div>
          <Link
            className="text-xs font-semibold text-emerald-300 hover:text-emerald-200"
            href="/transactions"
          >
            Ver todas
          </Link>
        </div>
        <TransactionsTable
          accounts={accounts}
          limit={5}
          transactions={transactions}
        />
      </Card>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800/70 bg-slate-900/30 px-4 py-3 text-[11px] text-slate-500">
        <span className="flex items-center gap-2">
          <span className="size-1.5 rounded-full bg-emerald-400" />
          Dados sincronizados com Open Finance
        </span>
        <span>Saldo cartões em aberto: {formatCurrency(data.liabilities)}</span>
      </div>
    </>
  );
}
