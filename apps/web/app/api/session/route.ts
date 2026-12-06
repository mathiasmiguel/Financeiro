import { NextResponse } from "next/server";
import { getOpenFinanceProvider } from "@/lib/open-finance";
import {
  clearSessionCookie,
  getSessionExpiration,
  passwordsMatch,
  setSessionCookie,
} from "@/lib/session";
import { readLimitedBody } from "@/lib/request";
import {
  clearLoginAttempts,
  consumeLoginAttempt,
} from "@/lib/login-rate-limit";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const provider = getOpenFinanceProvider();
  const requiresLogin = provider.source === "pluggy";
  const expiresAt = requiresLogin ? getSessionExpiration(request) : null;
  return NextResponse.json({
    source: provider.source,
    requiresLogin,
    authenticated: !requiresLogin || expiresAt !== null,
    ...(expiresAt === null ? {} : { expiresAt }),
  });
}

export async function POST(request: Request) {
  const provider = getOpenFinanceProvider();
  if (provider.source !== "pluggy") {
    return NextResponse.json({ authenticated: true, source: provider.source });
  }

  const password = process.env.FINANCEIRO_ACCESS_PASSWORD;
  const secret = process.env.APP_SESSION_SECRET;
  if (!password || !secret || secret.length < 32) {
    return NextResponse.json(
      {
        error:
          "Configure FINANCEIRO_ACCESS_PASSWORD e APP_SESSION_SECRET (mínimo 32 caracteres).",
      },
      { status: 503 },
    );
  }
  const rateLimit = await consumeLoginAttempt(request);
  if (!rateLimit.available) {
    return NextResponse.json(
      { error: "Serviço de proteção de login indisponível." },
      { status: 503 },
    );
  }
  if (!rateLimit.allowed) {
    return NextResponse.json(
      { error: "Muitas tentativas. Tente novamente mais tarde." },
      {
        status: 429,
        headers: { "Retry-After": String(rateLimit.retryAfterSeconds) },
      },
    );
  }
  let candidate: unknown;
  try {
    const result = await readLimitedBody(request, 4096);
    if (!result.ok) {
      return NextResponse.json(
        { error: "Requisição muito grande ou inválida." },
        { status: result.reason === "too-large" ? 413 : 400 },
      );
    }
    candidate = (JSON.parse(result.text) as { password?: unknown })?.password;
  } catch {
    return NextResponse.json({ error: "JSON inválido." }, { status: 400 });
  }
  if (
    typeof candidate !== "string" ||
    candidate.length > 1024 ||
    !(await passwordsMatch(candidate, password))
  ) {
    return NextResponse.json({ error: "Senha incorreta." }, { status: 401 });
  }

  await clearLoginAttempts(request);
  const response = NextResponse.json({
    authenticated: true,
    source: provider.source,
  });
  setSessionCookie(response);
  return response;
}

export async function DELETE() {
  const response = NextResponse.json({ authenticated: false });
  clearSessionCookie(response);
  return response;
}
