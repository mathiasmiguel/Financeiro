"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowDownLeft,
  ArrowRightLeft,
  ArrowUpRight,
  Bell,
  ChevronDown,
  CircleHelp,
  Command,
  CreditCard,
  LayoutDashboard,
  LogOut,
  Plus,
  Search,
  Settings2,
  WalletCards,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const navigation = [
  { href: "/", label: "Visão geral", icon: LayoutDashboard },
  { href: "/transactions", label: "Transações", icon: ArrowRightLeft },
  { href: "/accounts", label: "Contas & conexões", icon: WalletCards },
];

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const queryClient = useQueryClient();
  const session = useQuery({
    queryKey: ["session"],
    queryFn: async () => {
      const response = await fetch("/api/session", { cache: "no-store" });
      if (!response.ok) throw new Error("Não foi possível verificar a sessão.");
      return (await response.json()) as {
        requiresLogin: boolean;
        source: "mock" | "pluggy";
      };
    },
    enabled: false,
  });

  async function signOut() {
    await fetch("/api/session", { method: "DELETE" });
    await queryClient.invalidateQueries({ queryKey: ["session"] });
  }

  return (
    <div className="min-h-screen">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[252px] flex-col border-r border-slate-800/80 bg-[#0b111c] px-5 py-6 lg:flex">
        <Link className="flex items-center gap-3 px-2" href="/">
          <span className="grid size-10 place-items-center rounded-xl bg-emerald-400 text-slate-950">
            <WalletCards size={21} strokeWidth={2.5} />
          </span>
          <span>
            <span className="block text-base font-bold tracking-tight text-white">
              financeiro
            </span>
            <span className="block text-[11px] text-slate-500">
              PERSONAL FINANCE
            </span>
          </span>
        </Link>

        <div className="mt-10 px-2 text-[10px] font-bold uppercase tracking-[0.17em] text-slate-600">
          Workspace
        </div>
        <nav aria-label="Navegação principal" className="mt-3 space-y-1">
          {navigation.map(({ href, label, icon: Icon }) => {
            const active =
              href === "/" ? pathname === "/" : pathname.startsWith(href);
            return (
              <Link
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex items-center gap-3 rounded-xl px-3 py-3 text-[13px] font-medium transition",
                  active
                    ? "bg-emerald-400/10 text-emerald-300"
                    : "text-slate-400 hover:bg-slate-800/70 hover:text-slate-100",
                )}
                href={href}
                key={href}
              >
                <Icon size={17} />
                {label}
                {href === "/transactions" && (
                  <span className="ml-auto rounded-md bg-slate-800 px-2 py-0.5 text-[10px] text-slate-400">
                    60d
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        <div className="mt-9 px-2 text-[10px] font-bold uppercase tracking-[0.17em] text-slate-600">
          Preferências
        </div>
        <button className="mt-3 flex items-center gap-3 rounded-xl px-3 py-3 text-left text-[13px] font-medium text-slate-400 transition hover:bg-slate-800/70 hover:text-slate-100">
          <Settings2 size={17} /> Configurações
        </button>
        <button className="flex items-center gap-3 rounded-xl px-3 py-3 text-left text-[13px] font-medium text-slate-400 transition hover:bg-slate-800/70 hover:text-slate-100">
          <CircleHelp size={17} /> Central de ajuda
        </button>

        <div className="mt-auto rounded-2xl border border-slate-800 bg-slate-900/80 p-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-200">
            <span className="size-2 rounded-full bg-emerald-400 shadow-[0_0_10px_#34d399]" />
            Open Finance ativo
          </div>
          <p className="mt-2 text-[11px] leading-5 text-slate-500">
            Contas atualizadas com segurança. Seus dados permanecem privados.
          </p>
        </div>
      </aside>

      <div className="lg:pl-[252px]">
        <header className="sticky top-0 z-20 flex h-[72px] items-center justify-between border-b border-slate-800/80 bg-[#080d17]/85 px-4 backdrop-blur-xl sm:px-7 lg:px-10">
          <div className="flex items-center gap-3">
            <Link
              className="grid size-9 place-items-center rounded-xl bg-emerald-400 text-slate-950 lg:hidden"
              href="/"
              aria-label="Página inicial"
            >
              <WalletCards size={19} />
            </Link>
            <div className="hidden items-center gap-2 text-xs text-slate-500 sm:flex">
              Workspace <span className="text-slate-700">/</span>
              <span className="font-medium text-slate-200">
                {navigation.find((item) =>
                  item.href === "/"
                    ? pathname === "/"
                    : pathname.startsWith(item.href),
                )?.label ?? "Visão geral"}
              </span>
            </div>
            <span className="text-sm font-semibold text-white sm:hidden">
              financeiro
            </span>
          </div>
          <div className="hidden h-9 w-[270px] items-center gap-2 rounded-xl border border-slate-800 bg-slate-900/60 px-3 md:flex">
            <Search size={15} className="text-slate-500" />
            <span className="flex-1 text-xs text-slate-500">
              Buscar transações...
            </span>
            <kbd className="flex items-center gap-0.5 rounded border border-slate-700 px-1.5 py-0.5 text-[10px] text-slate-500">
              <Command size={10} /> K
            </kbd>
          </div>
          <div className="flex items-center gap-2 sm:gap-3">
            <button
              aria-label="Notificações"
              className="relative grid size-9 place-items-center rounded-xl text-slate-400 hover:bg-slate-800 hover:text-white"
            >
              <Bell size={17} />
              <span className="absolute right-2 top-2 size-1.5 rounded-full bg-emerald-400" />
            </button>
            <span className="hidden h-6 w-px bg-slate-800 sm:block" />
            <button className="flex items-center gap-2 rounded-xl py-1 pl-1 pr-1 text-left hover:bg-slate-900 sm:pr-2">
              <span className="grid size-8 place-items-center rounded-full bg-gradient-to-br from-emerald-300 to-teal-700 text-xs font-bold text-slate-950">
                MM
              </span>
              <span className="hidden text-xs font-semibold text-slate-200 sm:block">
                Minha conta
              </span>
              <ChevronDown className="hidden text-slate-500 sm:block" size={14} />
            </button>
            {session.data?.requiresLogin && (
              <button
                aria-label="Sair"
                className="grid size-9 place-items-center rounded-xl text-slate-500 hover:bg-slate-800 hover:text-white"
                onClick={() => void signOut()}
              >
                <LogOut size={16} />
              </button>
            )}
          </div>
        </header>

        <main className="mx-auto min-h-[calc(100vh-72px)] max-w-[1500px] px-4 pb-28 pt-7 sm:px-7 lg:px-10 lg:pb-10 lg:pt-9">
          {children}
        </main>
      </div>

      <nav
        aria-label="Navegação mobile"
        className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-3 border-t border-slate-800 bg-[#0b111c]/95 px-2 pb-[max(env(safe-area-inset-bottom),8px)] pt-2 backdrop-blur-xl lg:hidden"
      >
        {navigation.map(({ href, label, icon: Icon }) => {
          const active =
            href === "/" ? pathname === "/" : pathname.startsWith(href);
          return (
            <Link
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex flex-col items-center gap-1 py-1.5 text-[10px] font-medium",
                active ? "text-emerald-300" : "text-slate-500",
              )}
              href={href}
              key={href}
            >
              <Icon size={19} />
              {label}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}

export function PageHeading({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow: string;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.19em] text-emerald-300">
          {eyebrow}
        </p>
        <h1 className="text-[26px] font-semibold tracking-tight text-white sm:text-[30px]">
          {title}
        </h1>
        <p className="mt-1.5 text-sm text-slate-500">{description}</p>
      </div>
      {action}
    </div>
  );
}

export function QuickActionLinks() {
  const router = useRouter();
  return (
    <div className="flex flex-wrap gap-2">
      <Button
        onClick={() => router.push("/transactions")}
        variant="primary"
      >
        <Plus size={16} /> Nova transação
      </Button>
      <Button onClick={() => router.push("/accounts")} variant="outline">
        <CreditCard size={16} /> Conectar conta
      </Button>
    </div>
  );
}

export function FlowIcons() {
  return (
    <div className="flex items-center gap-2">
      <ArrowDownLeft className="text-emerald-300" size={16} />
      <ArrowUpRight className="text-rose-300" size={16} />
    </div>
  );
}
