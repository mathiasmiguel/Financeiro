import { NextResponse } from "next/server";
import { getOpenFinanceProvider } from "@/lib/open-finance";
import { hasValidSession, openFinanceUnauthorized } from "@/lib/session";
import { readLimitedBody } from "@/lib/request";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const provider = getOpenFinanceProvider();
  if (provider.source === "pluggy" && !hasValidSession(request)) {
    return NextResponse.json(openFinanceUnauthorized, { status: 401 });
  }

  let itemId: string | undefined;
  try {
    const result = await readLimitedBody(request, 4096);
    if (!result.ok) {
      return NextResponse.json(
        { error: "Requisição muito grande ou inválida." },
        { status: result.reason === "too-large" ? 413 : 400 },
      );
    }
    const body: unknown = JSON.parse(result.text);
    if (typeof body !== "object" || body === null || Array.isArray(body)) {
      return NextResponse.json({ error: "Requisição inválida." }, { status: 400 });
    }
    const candidate = (body as { itemId?: unknown }).itemId;
    if (candidate !== undefined) {
      if (
        typeof candidate !== "string" ||
        candidate.trim().length === 0 ||
        candidate.length > 128
      ) {
        return NextResponse.json({ error: "Conta inválida." }, { status: 400 });
      }
      itemId = candidate;
    }
  } catch {
    return NextResponse.json({ error: "JSON inválido." }, { status: 400 });
  }

  try {
    const webhookUrl = process.env.PLUGGY_WEBHOOK_URL;
    const connectToken = await provider.createConnectToken({
      ...(itemId ? { itemId } : {}),
      clientUserId: "financeiro-web-demo",
      ...(webhookUrl ? { webhookUrl } : {}),
    });
    return NextResponse.json(connectToken, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Não foi possível gerar o token de conexão.",
      },
      { status: 502 },
    );
  }
}
