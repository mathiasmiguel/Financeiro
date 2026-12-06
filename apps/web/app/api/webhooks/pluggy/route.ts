import { createHmac, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { readLimitedBody } from "@/lib/request";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const secret = process.env.PLUGGY_WEBHOOK_SECRET;
  if (!secret) {
    return NextResponse.json(
      { error: "Webhook Pluggy não configurado." },
      { status: 503 },
    );
  }

  const body = await readLimitedBody(request, 1_000_000);
  if (!body.ok) {
    return NextResponse.json(
      { error: "Payload muito grande ou inválido." },
      { status: body.reason === "too-large" ? 413 : 400 },
    );
  }
  const rawBody = body.text;
  const signature =
    request.headers.get("x-pluggy-signature") ??
    request.headers.get("x-webhook-signature");
  const expected = createHmac("sha256", secret).update(rawBody).digest();
  let received: Buffer;
  try {
    if (!signature || !/^[a-f\d]{64}$/i.test(signature)) throw new Error();
    received = Buffer.from(signature, "hex");
  } catch {
    return NextResponse.json({ error: "Assinatura inválida." }, { status: 401 });
  }
  if (
    received.length !== expected.length ||
    !timingSafeEqual(received, expected)
  ) {
    return NextResponse.json({ error: "Assinatura inválida." }, { status: 401 });
  }

  let payload: unknown;
  try {
    payload = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: "JSON inválido." }, { status: 400 });
  }
  if (
    typeof payload !== "object" ||
    payload === null ||
    !("event" in payload) ||
    typeof payload.event !== "string" ||
    !["item/updated", "transactions/created"].includes(payload.event)
  ) {
    return NextResponse.json({ error: "Evento não suportado." }, { status: 400 });
  }
  return NextResponse.json({ received: true }, { status: 202 });
}
