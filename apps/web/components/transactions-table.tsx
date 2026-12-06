"use client";

import { ArrowDownLeft, ArrowLeftRight, ArrowUpRight } from "lucide-react";
import type { OpenFinanceAccount, OpenFinanceTransaction } from "@financeiro/core/services/open-finance";
import { categoryLabel, transactionTypeLabel } from "@/components/finance-data";
import { formatCurrency, formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";

export function TransactionsTable({
  transactions,
  accounts,
  limit,
}: {
  transactions: OpenFinanceTransaction[];
  accounts: OpenFinanceAccount[];
  limit?: number;
}) {
  const rows = limit ? transactions.slice(0, limit) : transactions;
  const accountNames = new Map(accounts.map((account) => [account.id, account.name]));

  if (rows.length === 0) {
    return (
      <div className="grid min-h-40 place-items-center px-4 text-center text-sm text-slate-500">
        Nenhuma transação encontrada para estes filtros.
      </div>
    );
  }

  return (
    <div className="scrollbar-thin overflow-x-auto">
      <table className="w-full min-w-[700px] border-collapse text-left">
        <thead>
          <tr className="border-y border-slate-800 text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-500">
            <th className="px-5 py-3.5">Descrição</th>
            <th className="px-4 py-3.5">Conta</th>
            <th className="px-4 py-3.5">Categoria</th>
            <th className="px-4 py-3.5">Data</th>
            <th className="px-5 py-3.5 text-right">Valor</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-800/70">
          {rows.map((transaction) => {
            const income = transaction.type === "INCOME";
            const transfer = transaction.type === "TRANSFER";
            const Icon = income
              ? ArrowDownLeft
              : transfer
                ? ArrowLeftRight
                : ArrowUpRight;
            return (
              <tr
                className="group transition hover:bg-slate-800/25"
                key={transaction.id}
              >
                <td className="px-5 py-3.5">
                  <div className="flex items-center gap-3">
                    <span
                      className={cn(
                        "grid size-9 shrink-0 place-items-center rounded-xl",
                        income
                          ? "bg-emerald-400/10 text-emerald-300"
                          : transfer
                            ? "bg-sky-400/10 text-sky-300"
                            : "bg-slate-800 text-slate-300",
                      )}
                    >
                      <Icon size={16} />
                    </span>
                    <div className="min-w-0">
                      <p className="max-w-[260px] truncate text-[13px] font-medium text-slate-200">
                        {transaction.description}
                      </p>
                      <p className="mt-1 text-[10px] text-slate-500">
                        {transactionTypeLabel(transaction.type)}
                      </p>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3.5 text-xs text-slate-400">
                  {accountNames.get(transaction.accountId) ?? "Conta"}
                </td>
                <td className="px-4 py-3.5">
                  <span className="rounded-lg bg-slate-800/80 px-2.5 py-1.5 text-[10px] font-medium text-slate-300">
                    {categoryLabel(transaction.categoryId)}
                  </span>
                </td>
                <td className="px-4 py-3.5 text-xs text-slate-500">
                  {formatDate(transaction.occurredAt)}
                </td>
                <td
                  className={cn(
                    "px-5 py-3.5 text-right text-[13px] font-semibold tabular-nums",
                    income ? "text-emerald-300" : "text-slate-200",
                  )}
                >
                  {income ? "+" : transfer ? "" : "−"}
                  {formatCurrency(transaction.amount)}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
