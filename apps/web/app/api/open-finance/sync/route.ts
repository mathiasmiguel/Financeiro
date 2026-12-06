import { NextResponse } from "next/server";
import { getOpenFinanceProvider } from "@/lib/open-finance";
import { hasValidSession, openFinanceUnauthorized } from "@/lib/session";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(request: Request) {
  return syncSnapshot(request);
}

async function syncSnapshot(request: Request) {
  try {
    const provider = getOpenFinanceProvider();
    if (provider.source === "pluggy" && !hasValidSession(request)) {
      return NextResponse.json(openFinanceUnauthorized, { status: 401 });
    }
    return NextResponse.json(await provider.synchronize(), {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Falha ao carregar dados do Open Finance.",
      },
      { status: 502 },
    );
  }
}

export async function POST(request: Request) {
  return syncSnapshot(request);
}
