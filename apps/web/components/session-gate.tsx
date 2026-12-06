"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowRight, ShieldCheck } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/field";

interface SessionStatus {
  authenticated: boolean;
  requiresLogin: boolean;
  source: "mock" | "pluggy";
  expiresAt?: number;
}

export function SessionGate({ children }: { children: React.ReactNode }) {
  const queryClient = useQueryClient();
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const session = useQuery({
    queryKey: ["session"],
    queryFn: async () => {
      const response = await fetch("/api/session", { cache: "no-store" });
      if (!response.ok) throw new Error("Não foi possível verificar a sessão.");
      return (await response.json()) as SessionStatus;
    },
    refetchInterval: (query) => {
      const expiresAt = query.state.data?.expiresAt;
      return expiresAt
        ? Math.max(1000, expiresAt - Date.now() + 1000)
        : 5 * 60 * 1000;
    },
    refetchOnWindowFocus: true,
    staleTime: 0,
  });

  useEffect(() => {
    if (
      session.isError ||
      (session.data?.requiresLogin && !session.data.authenticated)
    ) {
      queryClient.removeQueries({
        predicate: (query) => query.queryKey[0] !== "session",
      });
    }
  }, [queryClient, session.data, session.isError]);

  async function signIn(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const response = await fetch("/api/session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password }),
    });
    const body = await response.json().catch(() => null);
    if (!response.ok) {
      setError(body?.error ?? "Não foi possível entrar.");
      return;
    }
    setPassword("");
    await queryClient.invalidateQueries({ queryKey: ["session"] });
  }

  if (session.isPending) {
    return <div className="min-h-screen animate-pulse bg-slate-950" />;
  }

  if (session.data?.requiresLogin && !session.data.authenticated) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-950 p-4">
        <Card className="w-full max-w-md p-8">
          <div className="mb-6 flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-400/10 text-emerald-300">
            <ShieldCheck />
          </div>
          <h1 className="text-2xl font-semibold text-white">Acesso protegido</h1>
          <p className="mt-2 text-sm leading-6 text-slate-400">
            Entre com a senha configurada no servidor para acessar seus dados
            financeiros.
          </p>
          <form className="mt-6 space-y-4" onSubmit={signIn}>
            <label className="block space-y-2 text-sm text-slate-300">
              Senha de acesso
              <Input
                autoComplete="current-password"
                onChange={(event) => setPassword(event.target.value)}
                required
                type="password"
                value={password}
              />
            </label>
            {error && <p className="text-sm text-rose-300">{error}</p>}
            <Button className="w-full" type="submit" variant="primary">
              Entrar <ArrowRight size={16} />
            </Button>
          </form>
        </Card>
      </main>
    );
  }

  if (session.isError) {
    return (
      <main className="grid min-h-screen place-items-center bg-slate-950 p-6 text-center">
        <div>
          <p className="text-lg font-semibold text-white">
            Não foi possível carregar o Financeiro
          </p>
          <p className="mt-2 text-sm text-slate-400">{session.error.message}</p>
          <Button
            className="mt-5"
            onClick={() => void session.refetch()}
            variant="outline"
          >
            Tentar novamente
          </Button>
        </div>
      </main>
    );
  }

  return children;
}
