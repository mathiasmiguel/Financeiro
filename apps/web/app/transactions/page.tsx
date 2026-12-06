"use client";

import type {
  OpenFinanceTransaction,
  OpenFinanceTransactionType,
} from "@financeiro/core/services/open-finance";
import {
  ArrowDownUp,
  FileStack,
  Plus,
  Search,
  Split,
} from "lucide-react";
import { useMemo, useState } from "react";
import { PageHeading } from "@/components/app-shell";
import {
  categoryLabel,
  categoryLabels,
  useFinanceData,
} from "@/components/finance-data";
import { TransactionsTable } from "@/components/transactions-table";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog } from "@/components/ui/dialog";
import { Input, Select } from "@/components/ui/field";
import { formatCurrency } from "@/lib/format";

const categories = Object.keys(categoryLabels);

function parseAmountCents(value: string): number | null {
  const normalized = value.trim().replace(",", ".");
  if (!/^\d+(?:\.\d{1,2})?$/.test(normalized)) return null;

  const [whole, fraction = ""] = normalized.split(".");
  const cents = Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
  return Number.isSafeInteger(cents) ? cents : null;
}

function AddTransactionDialog({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { accounts, transactions, addTransaction, splitTransaction } =
    useFinanceData();
  const [mode, setMode] = useState<"new" | "split">("new");
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [accountId, setAccountId] = useState("");
  const [categoryId, setCategoryId] = useState("alimentacao");
  const [type, setType] = useState<OpenFinanceTransactionType>("EXPENSE");
  const [originalId, setOriginalId] = useState("");
  const [firstAmount, setFirstAmount] = useState("");
  const [secondAmount, setSecondAmount] = useState("");
  const [message, setMessage] = useState("");

  const expenses = transactions.filter(
    (transaction) => transaction.type === "EXPENSE",
  );

  function reset() {
    setDescription("");
    setAmount("");
    setMessage("");
  }

  function saveNew(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsedAmount = Number(amount.replace(",", "."));
    if (!accountId || !Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setMessage("Informe uma conta e um valor maior que zero.");
      return;
    }
    addTransaction({
      id: `manual-${crypto.randomUUID()}`,
      accountId,
      description: description.trim(),
      amount: Math.round(parsedAmount * 100) / 100,
      type,
      categoryId,
      occurredAt: new Date().toISOString(),
      currency: "BRL",
    });
    reset();
    onClose();
  }

  function saveSplit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const original = transactions.find((transaction) => transaction.id === originalId);
    const firstCents = parseAmountCents(firstAmount);
    const secondCents = parseAmountCents(secondAmount);
    if (
      !original ||
      firstCents === null ||
      secondCents === null ||
      firstCents <= 0 ||
      secondCents <= 0 ||
      firstCents + secondCents !== Math.round(original.amount * 100)
    ) {
      setMessage("As duas partes devem ser positivas e somar o valor original.");
      return;
    }
    const splitDescription = description.trim() || original.description;
    splitTransaction(original.id, [
      {
        ...original,
        id: `split-${crypto.randomUUID()}-1`,
        description: `${splitDescription} · parte 1`,
        amount: firstCents / 100,
        categoryId,
      },
      {
        ...original,
        id: `split-${crypto.randomUUID()}-2`,
        description: `${splitDescription} · parte 2`,
        amount: secondCents / 100,
        categoryId,
      },
    ]);
    reset();
    onClose();
  }

  return (
    <Dialog onClose={onClose} open={open} title="Lançamento financeiro">
      <div className="mb-5 grid grid-cols-2 rounded-xl bg-slate-950 p-1">
        <button
          className={`flex items-center justify-center gap-2 rounded-lg py-2.5 text-xs font-semibold ${
            mode === "new" ? "bg-slate-800 text-white" : "text-slate-500"
          }`}
          onClick={() => {
            setMode("new");
            setMessage("");
          }}
          type="button"
        >
          <Plus size={14} /> Novo lançamento
        </button>
        <button
          className={`flex items-center justify-center gap-2 rounded-lg py-2.5 text-xs font-semibold ${
            mode === "split" ? "bg-slate-800 text-white" : "text-slate-500"
          }`}
          onClick={() => {
            setMode("split");
            setMessage("");
          }}
          type="button"
        >
          <Split size={14} /> Dividir transação
        </button>
      </div>

      {mode === "new" ? (
        <form className="space-y-4" onSubmit={saveNew}>
          <label className="block space-y-2 text-xs text-slate-400">
            Descrição
            <Input
              onChange={(event) => setDescription(event.target.value)}
              placeholder="Ex.: supermercado"
              required
              value={description}
            />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block space-y-2 text-xs text-slate-400">
              Valor
              <Input
                min="0.01"
                onChange={(event) => setAmount(event.target.value)}
                placeholder="0,00"
                required
                step="0.01"
                type="number"
                value={amount}
              />
            </label>
            <label className="block space-y-2 text-xs text-slate-400">
              Tipo
              <Select
                onChange={(event) =>
                  setType(event.target.value as OpenFinanceTransactionType)
                }
                value={type}
              >
                <option value="EXPENSE">Despesa</option>
                <option value="INCOME">Receita</option>
                <option value="TRANSFER">Transferência</option>
              </Select>
            </label>
          </div>
          <label className="block space-y-2 text-xs text-slate-400">
            Conta
            <Select
              onChange={(event) => setAccountId(event.target.value)}
              required
              value={accountId}
            >
              <option value="">Selecione uma conta</option>
              {accounts.map((account) => (
                <option key={account.id} value={account.id}>
                  {account.name}
                </option>
              ))}
            </Select>
          </label>
          <label className="block space-y-2 text-xs text-slate-400">
            Categoria
            <Select
              onChange={(event) => setCategoryId(event.target.value)}
              value={categoryId}
            >
              {categories.map((category) => (
                <option key={category} value={category}>
                  {categoryLabel(category)}
                </option>
              ))}
            </Select>
          </label>
          {message && <p className="text-xs text-rose-300">{message}</p>}
          <Button className="w-full" type="submit" variant="primary">
            Salvar lançamento
          </Button>
        </form>
      ) : (
        <form className="space-y-4" onSubmit={saveSplit}>
          <label className="block space-y-2 text-xs text-slate-400">
            Despesa para dividir
            <Select
              onChange={(event) => {
                setOriginalId(event.target.value);
                const original = expenses.find(
                  (transaction) => transaction.id === event.target.value,
                );
                if (original) {
                  setFirstAmount((original.amount / 2).toFixed(2));
                  setSecondAmount((original.amount / 2).toFixed(2));
                  setDescription(original.description);
                }
              }}
              required
              value={originalId}
            >
              <option value="">Selecione uma transação</option>
              {expenses.slice(0, 100).map((transaction) => (
                <option key={transaction.id} value={transaction.id}>
                  {transaction.description} — {formatCurrency(transaction.amount)}
                </option>
              ))}
            </Select>
          </label>
          <label className="block space-y-2 text-xs text-slate-400">
            Descrição do grupo
            <Input
              onChange={(event) => setDescription(event.target.value)}
              value={description}
            />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block space-y-2 text-xs text-slate-400">
              Parte 1
              <Input
                min="0.01"
                onChange={(event) => setFirstAmount(event.target.value)}
                required
                step="0.01"
                type="number"
                value={firstAmount}
              />
            </label>
            <label className="block space-y-2 text-xs text-slate-400">
              Parte 2
              <Input
                min="0.01"
                onChange={(event) => setSecondAmount(event.target.value)}
                required
                step="0.01"
                type="number"
                value={secondAmount}
              />
            </label>
          </div>
          <label className="block space-y-2 text-xs text-slate-400">
            Categoria das partes
            <Select
              onChange={(event) => setCategoryId(event.target.value)}
              value={categoryId}
            >
              {categories.map((category) => (
                <option key={category} value={category}>
                  {categoryLabel(category)}
                </option>
              ))}
            </Select>
          </label>
          {message && <p className="text-xs text-rose-300">{message}</p>}
          <Button className="w-full" type="submit" variant="primary">
            Dividir despesa
          </Button>
        </form>
      )}
    </Dialog>
  );
}

export default function TransactionsPage() {
  const { accounts, transactions, isLoading } = useFinanceData();
  const [search, setSearch] = useState("");
  const [accountId, setAccountId] = useState("all");
  const [categoryId, setCategoryId] = useState("all");
  const [type, setType] = useState("all");
  const [period, setPeriod] = useState("30");
  const [grouped, setGrouped] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [page, setPage] = useState(1);

  const filtered = useMemo(() => {
    const cutoff = Date.now() - Number(period) * 86_400_000;
    const normalized = search.trim().toLocaleLowerCase("pt-BR");
    return transactions
      .filter((transaction) => {
        const accountMatches =
          accountId === "all" || transaction.accountId === accountId;
        const categoryMatches =
          categoryId === "all" || transaction.categoryId === categoryId;
        const typeMatches = type === "all" || transaction.type === type;
        const searchMatches =
          !normalized ||
          transaction.description.toLocaleLowerCase("pt-BR").includes(normalized) ||
          categoryLabel(transaction.categoryId)
            .toLocaleLowerCase("pt-BR")
            .includes(normalized);
        const dateMatches = new Date(transaction.occurredAt).getTime() >= cutoff;
        return (
          accountMatches &&
          categoryMatches &&
          typeMatches &&
          searchMatches &&
          dateMatches
        );
      })
      .sort(
        (left, right) =>
          new Date(right.occurredAt).getTime() -
          new Date(left.occurredAt).getTime(),
      );
  }, [transactions, accountId, categoryId, type, search, period]);

  const pageSize = 25;
  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, pageCount);
  const pageTransactions = filtered.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize,
  );

  const groupedTransactions = useMemo(() => {
    const groups = new Map<string, OpenFinanceTransaction[]>();
    for (const transaction of pageTransactions) {
      const key = transaction.categoryId ?? "outros";
      groups.set(key, [...(groups.get(key) ?? []), transaction]);
    }
    return [...groups.entries()].sort((left, right) =>
      categoryLabel(left[0]).localeCompare(categoryLabel(right[0]), "pt-BR"),
    );
  }, [pageTransactions]);

  return (
    <>
      <PageHeading
        action={
          <Button onClick={() => setDialogOpen(true)} variant="primary">
            <Plus size={16} /> Nova transação
          </Button>
        }
        description="Busque, filtre e organize suas movimentações."
        eyebrow="Movimentações"
        title="Transações"
      />

      <Card className="mb-5 p-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-[minmax(220px,1.5fr)_repeat(4,minmax(130px,1fr))_auto]">
          <label className="relative">
            <Search
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"
              size={16}
            />
            <Input
              className="pl-9"
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Buscar descrição..."
              value={search}
            />
          </label>
          <Select
            aria-label="Filtrar por conta"
            onChange={(event) => setAccountId(event.target.value)}
            value={accountId}
          >
            <option value="all">Todas as contas</option>
            {accounts.map((account) => (
              <option key={account.id} value={account.id}>
                {account.name}
              </option>
            ))}
          </Select>
          <Select
            aria-label="Filtrar por categoria"
            onChange={(event) => setCategoryId(event.target.value)}
            value={categoryId}
          >
            <option value="all">Todas as categorias</option>
            {categories.map((category) => (
              <option key={category} value={category}>
                {categoryLabel(category)}
              </option>
            ))}
          </Select>
          <Select
            aria-label="Filtrar por tipo"
            onChange={(event) => setType(event.target.value)}
            value={type}
          >
            <option value="all">Todos os tipos</option>
            <option value="EXPENSE">Despesas</option>
            <option value="INCOME">Receitas</option>
            <option value="TRANSFER">Transferências</option>
          </Select>
          <Select
            aria-label="Filtrar por período"
            onChange={(event) => setPeriod(event.target.value)}
            value={period}
          >
            <option value="7">Últimos 7 dias</option>
            <option value="30">Últimos 30 dias</option>
            <option value="60">Últimos 60 dias</option>
          </Select>
          <Button
            onClick={() => setGrouped((current) => !current)}
            variant={grouped ? "primary" : "outline"}
          >
            <FileStack size={15} />
            <span className="hidden 2xl:inline">
              {grouped ? "Lista" : "Agrupar"}
            </span>
          </Button>
        </div>
        <div className="mt-4 flex items-center justify-between border-t border-slate-800 pt-3 text-xs">
          <span className="text-slate-500">
            {isLoading
              ? "Carregando..."
              : `${filtered.length} movimentações · página ${currentPage} de ${pageCount}`}
          </span>
          <span className="flex items-center gap-1.5 text-slate-500">
            <ArrowDownUp size={13} /> Mais recentes
          </span>
        </div>
      </Card>

      {grouped ? (
        <div className="space-y-4">
          {groupedTransactions.map(([category, items]) => (
            <Card className="overflow-hidden" key={category}>
              <div className="flex items-center justify-between px-5 py-4">
                <h2 className="text-sm font-semibold text-slate-200">
                  {categoryLabel(category)}
                </h2>
                <span className="text-xs text-slate-500">
                  {items.length} lançamentos
                </span>
              </div>
              <TransactionsTable accounts={accounts} transactions={items} />
            </Card>
          ))}
          {groupedTransactions.length === 0 && (
            <Card className="p-10 text-center text-sm text-slate-500">
              Nenhuma movimentação corresponde aos filtros.
            </Card>
          )}
        </div>
      ) : (
        <Card className="overflow-hidden">
          <TransactionsTable
            accounts={accounts}
            transactions={pageTransactions}
          />
        </Card>
      )}

      {filtered.length > pageSize && (
        <div className="mt-4 flex items-center justify-between">
          <p className="text-xs text-slate-500">
            Exibindo {(currentPage - 1) * pageSize + 1}–
            {Math.min(currentPage * pageSize, filtered.length)} de{" "}
            {filtered.length}
          </p>
          <div className="flex gap-2">
            <Button
              disabled={currentPage === 1}
              onClick={() => setPage((value) => Math.max(1, value - 1))}
              variant="outline"
            >
              Anterior
            </Button>
            <Button
              disabled={currentPage === pageCount}
              onClick={() =>
                setPage((value) => Math.min(pageCount, value + 1))
              }
              variant="outline"
            >
              Próxima
            </Button>
          </div>
        </div>
      )}

      <div className="fixed bottom-20 right-4 z-20 lg:hidden">
        <Button
          aria-label="Nova transação"
          className="size-14 rounded-full p-0 shadow-xl shadow-emerald-950/50"
          onClick={() => setDialogOpen(true)}
          variant="primary"
        >
          <Plus size={22} />
        </Button>
      </div>
      <AddTransactionDialog
        onClose={() => setDialogOpen(false)}
        open={dialogOpen}
      />
    </>
  );
}
