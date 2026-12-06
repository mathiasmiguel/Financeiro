"use client";

import {
  AlertTriangle,
  ArrowUpRight,
  Building2,
  Check,
  CircleCheck,
  Clock3,
  CreditCard,
  Landmark,
  Link2,
  LoaderCircle,
  Plus,
  RefreshCw,
  ShieldCheck,
  Wallet,
} from "lucide-react";
import { useState } from "react";
import {
  useCreateConnectToken,
} from "@financeiro/core/hooks";
import type { OpenFinanceItem } from "@financeiro/core/services/open-finance";
import { PageHeading } from "@/components/app-shell";
import { useFinanceData } from "@/components/finance-data";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog } from "@/components/ui/dialog";
import { formatCurrency } from "@/lib/format";
import { openFinanceClient } from "@/lib/open-finance-client";
import { cn } from "@/lib/utils";

const institutionStyles: Record<string, { color: string; letters: string }> = {
  Nubank: { color: "bg-violet-500/15 text-violet-300", letters: "nu" },
  "Itaú": { color: "bg-orange-400/15 text-orange-300", letters: "it" },
  "Banco do Brasil": { color: "bg-sky-400/15 text-sky-300", letters: "bb" },
};

function accountTypeLabel(type: string) {
  return {
    CHECKING: "Conta corrente",
    SAVINGS: "Poupança",
    CREDIT_CARD: "Cartão de crédito",
    CASH: "Carteira",
    INVESTMENT: "Investimentos",
  }[type] ?? type;
}

function ConnectionDialog({
  items,
  open,
  onClose,
}: {
  items: OpenFinanceItem[];
  open: boolean;
  onClose: () => void;
}) {
  const connect = useCreateConnectToken(openFinanceClient);
  const [selectedItem, setSelectedItem] = useState("");

  function startConnection(itemId?: string) {
    connect.mutate(itemId ? { itemId } : {}, {
      onSuccess: () => setSelectedItem(itemId ?? "new"),
    });
  }

  const token = connect.data;
  return (
    <Dialog onClose={onClose} open={open} title="Conectar instituição">
      {!token ? (
        <>
          <p className="mb-5 text-sm leading-6 text-slate-400">
            Conecte sua instituição financeira com segurança ou gere um token
            para atualizar uma conexão existente.
          </p>
          <div className="space-y-2">
            {items.map((item) => {
              const style = institutionStyles[item.connectorName] ?? {
                color: "bg-slate-700 text-slate-200",
                letters: "fi",
              };
              return (
                <button
                  className="flex w-full items-center gap-3 rounded-xl border border-slate-800 bg-slate-950/60 p-3 text-left transition hover:border-emerald-500/50 hover:bg-slate-900"
                  key={item.id}
                  onClick={() => startConnection(item.id)}
                  type="button"
                >
                  <span
                    className={cn(
                      "grid size-10 place-items-center rounded-xl text-sm font-bold",
                      style.color,
                    )}
                  >
                    {style.letters}
                  </span>
                  <span className="flex-1">
                    <span className="block text-sm font-semibold text-slate-200">
                      {item.connectorName}
                    </span>
                    <span className="mt-1 block text-[11px] text-slate-500">
                      Open Finance Brasil
                    </span>
                  </span>
                  <ArrowUpRight size={16} className="text-slate-500" />
                </button>
              );
            })}
          </div>
          <Button
            className="mt-4 w-full"
            disabled={connect.isPending}
            onClick={() => startConnection()}
            variant="primary"
          >
            {connect.isPending ? (
              <LoaderCircle className="animate-spin" size={16} />
            ) : (
              <Plus size={16} />
            )}
            {connect.isPending ? "Preparando conexão..." : "Gerar token de conexão"}
          </Button>
          {connect.error && (
            <p className="mt-3 text-xs text-rose-300">{connect.error.message}</p>
          )}
        </>
      ) : (
        <div className="text-center">
          <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-emerald-400/10 text-emerald-300">
            <Check size={22} />
          </span>
          <h3 className="mt-4 text-base font-semibold text-white">
            Token pronto
          </h3>
          <p className="mt-2 text-sm text-slate-400">
            {selectedItem === "new"
              ? "Use este token para abrir o widget de conexão Pluggy."
              : "Use este token para atualizar a conexão escolhida."}
          </p>
          <code className="mt-4 block break-all rounded-xl border border-slate-800 bg-slate-950 p-3 text-left text-xs text-emerald-200">
            {token.accessToken}
          </code>
          <p className="mt-3 text-left text-[11px] text-slate-500">
            Válido até {new Date(token.expiresAt).toLocaleTimeString("pt-BR")}.
            Tokens são temporários e não devem ser armazenados.
          </p>
          <Button
            className="mt-5 w-full"
            onClick={() => {
              connect.reset();
              setSelectedItem("");
              onClose();
            }}
            variant="secondary"
          >
            Fechar
          </Button>
        </div>
      )}
    </Dialog>
  );
}

export default function AccountsPage() {
  const { accounts, items, isLoading, isSyncing, syncError, synchronize } =
    useFinanceData();
  const [dialogOpen, setDialogOpen] = useState(false);

  return (
    <>
      <PageHeading
        action={
          <div className="flex flex-wrap gap-2">
            <Button
              disabled={isSyncing}
              onClick={synchronize}
              variant="outline"
            >
              <RefreshCw
                className={isSyncing ? "animate-spin" : ""}
                size={15}
              />
              {isSyncing
                ? "Sincronizando..."
                : "Simular Sincronização Open Finance"}
            </Button>
            <Button onClick={() => setDialogOpen(true)} variant="primary">
              <Plus size={16} /> Conectar conta
            </Button>
          </div>
        }
        description="Acompanhe suas contas, cartões e conexões bancárias."
        eyebrow="Open Finance"
        title="Contas & conexões"
      />

      <Card className="mb-6 flex flex-col gap-4 border-emerald-900/50 bg-emerald-950/20 p-5 sm:flex-row sm:items-center">
        <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-emerald-400/10 text-emerald-300">
          <ShieldCheck size={21} />
        </span>
        <div className="flex-1">
          <h2 className="text-sm font-semibold text-slate-100">
            Conexões protegidas pelo Open Finance
          </h2>
          <p className="mt-1 text-xs leading-5 text-slate-400">
            Você controla o compartilhamento dos seus dados. As conexões podem
            ser revogadas diretamente no seu banco.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 self-start rounded-lg bg-emerald-400/10 px-2.5 py-1.5 text-[10px] font-semibold text-emerald-300 sm:self-center">
          <CircleCheck size={13} /> Conexões ativas
        </span>
      </Card>

      {syncError && (
        <Card className="mb-5 flex items-center gap-3 border-rose-900/70 bg-rose-950/30 p-4">
          <AlertTriangle className="shrink-0 text-rose-300" size={18} />
          <p className="text-sm text-rose-200">{syncError.message}</p>
        </Card>
      )}

      <div className="mb-4 flex items-center justify-between">
        <div>
          <h2 className="text-sm font-semibold text-slate-100">
            Suas contas e cartões
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            {isLoading ? "Carregando conexões..." : `${accounts.length} contas conectadas`}
          </p>
        </div>
        <span className="hidden items-center gap-1.5 text-[11px] text-slate-500 sm:flex">
          <Clock3 size={13} /> Atualizado agora
        </span>
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        {accounts.map((account) => {
          const institution =
            institutionStyles[account.institution] ?? {
              color: "bg-slate-700 text-slate-200",
              letters: "fi",
            };
          const isCard = account.type === "CREDIT_CARD";
          const creditLimit = account.creditLimit ?? 0;
          const available = account.availableCreditLimit ?? 0;
          const usedPercent =
            creditLimit > 0
              ? Math.min((account.balance / creditLimit) * 100, 100)
              : 0;
          const item = items.find((connected) => connected.id === account.itemId);
          const Icon = isCard ? CreditCard : Landmark;
          return (
            <Card className="overflow-hidden p-5 sm:p-6" key={account.id}>
              <div className="flex items-start gap-4">
                <span
                  className={cn(
                    "grid size-12 shrink-0 place-items-center rounded-2xl text-sm font-bold",
                    institution.color,
                  )}
                >
                  {isCard ? <Icon size={20} /> : institution.letters}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-semibold text-slate-100">
                        {account.name}
                      </h3>
                      <p className="mt-1 text-xs text-slate-500">
                        {account.institution} · {accountTypeLabel(account.type)}
                      </p>
                    </div>
                    <span
                      className={cn(
                        "inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[10px] font-semibold",
                        item?.status === "UPDATED"
                          ? "bg-emerald-400/10 text-emerald-300"
                          : "bg-amber-400/10 text-amber-300",
                      )}
                    >
                      {item?.status === "UPDATED" ? (
                        <CircleCheck size={12} />
                      ) : (
                        <AlertTriangle size={12} />
                      )}
                      {item?.status === "UPDATED" ? "Conectada" : item?.status}
                    </span>
                  </div>
                  <div className="mt-6 flex items-end justify-between gap-3">
                    <div>
                      <p className="text-[11px] text-slate-500">
                        {isCard ? "Fatura atual" : "Saldo disponível"}
                      </p>
                      <p className="mt-1.5 text-xl font-semibold text-white tabular-nums">
                        {formatCurrency(account.balance)}
                      </p>
                    </div>
                    {isCard ? (
                      <div className="text-right">
                        <p className="text-[11px] text-slate-500">Disponível</p>
                        <p className="mt-1.5 text-sm font-semibold text-emerald-300 tabular-nums">
                          {formatCurrency(available)}
                        </p>
                      </div>
                    ) : (
                      <span className="grid size-9 place-items-center rounded-xl bg-slate-800 text-slate-400">
                        {account.type === "CASH" ? (
                          <Wallet size={16} />
                        ) : (
                          <Building2 size={16} />
                        )}
                      </span>
                    )}
                  </div>
                  {isCard && (
                    <div className="mt-5">
                      <div className="mb-2 flex justify-between text-[10px] text-slate-500">
                        <span>Limite utilizado</span>
                        <span>
                          {formatCurrency(account.balance)} de{" "}
                          {formatCurrency(creditLimit)}
                        </span>
                      </div>
                      <div
                        aria-label={`Limite utilizado ${Math.round(usedPercent)}%`}
                        className="h-1.5 overflow-hidden rounded-full bg-slate-800"
                        role="progressbar"
                        aria-valuemax={100}
                        aria-valuemin={0}
                        aria-valuenow={Math.round(usedPercent)}
                      >
                        <span
                          className="block h-full rounded-full bg-gradient-to-r from-indigo-400 to-violet-400"
                          style={{ width: `${usedPercent}%` }}
                        />
                      </div>
                    </div>
                  )}
                </div>
              </div>
              <div className="mt-5 flex items-center justify-between border-t border-slate-800 pt-4">
                <span className="text-[10px] text-slate-500">
                  Sincronizado automaticamente
                </span>
                <button
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-300 hover:text-emerald-200"
                  onClick={() => setDialogOpen(true)}
                >
                  Atualizar conexão <Link2 size={13} />
                </button>
              </div>
            </Card>
          );
        })}
      </div>

      {!isLoading && accounts.length === 0 && (
        <Card className="mt-4 p-10 text-center">
          <Landmark className="mx-auto text-slate-500" size={30} />
          <h3 className="mt-4 text-sm font-semibold text-white">
            Nenhuma conta conectada
          </h3>
          <p className="mt-2 text-xs text-slate-500">
            Conecte seu banco ou simule uma sincronização para começar.
          </p>
          <Button className="mt-5" onClick={synchronize} variant="primary">
            <RefreshCw size={15} /> Simular sincronização
          </Button>
        </Card>
      )}

      <ConnectionDialog
        items={items}
        onClose={() => setDialogOpen(false)}
        open={dialogOpen}
      />
    </>
  );
}
