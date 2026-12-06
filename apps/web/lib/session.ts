import { createHmac, timingSafeEqual } from "node:crypto";
import type { NextResponse } from "next/server";

const SESSION_COOKIE = "financeiro_session";
const SESSION_DURATION_SECONDS = 60 * 60 * 24;

function sessionSecret(): string | undefined {
  return process.env.APP_SESSION_SECRET;
}

function sign(payload: string, secret: string): string {
  return createHmac("sha256", secret).update(payload).digest("hex");
}

export function hasValidSession(request: Request): boolean {
  const secret = sessionSecret();
  if (!secret) return false;
  const cookie = request.headers
    .get("cookie")
    ?.split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${SESSION_COOKIE}=`))
    ?.slice(SESSION_COOKIE.length + 1);
  if (!cookie) return false;

  let decodedCookie: string;
  try {
    decodedCookie = decodeURIComponent(cookie);
  } catch {
    return false;
  }
  const [payload, signature] = decodedCookie.split(".");
  if (!payload || !signature) return false;
  const [userId, expiration] = payload.split("|");
  if (
    userId !== "financeiro-single-user" ||
    !expiration ||
    Number(expiration) <= Math.floor(Date.now() / 1000)
  ) {
    return false;
  }
  const expected = sign(payload, secret);
  const expectedHash = createHmac("sha256", secret).update(expected).digest();
  const receivedHash = createHmac("sha256", secret).update(signature).digest();
  return timingSafeEqual(expectedHash, receivedHash);
}

export function setSessionCookie(response: NextResponse): void {
  const secret = sessionSecret();
  if (!secret) throw new Error("APP_SESSION_SECRET is required.");
  const expiration = Math.floor(Date.now() / 1000) + SESSION_DURATION_SECONDS;
  const payload = `financeiro-single-user|${expiration}`;
  const value = `${payload}.${sign(payload, secret)}`;
  response.cookies.set(SESSION_COOKIE, value, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: SESSION_DURATION_SECONDS,
  });
}

export function clearSessionCookie(response: NextResponse): void {
  response.cookies.set(SESSION_COOKIE, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: 0,
  });
}

export function passwordsMatch(candidate: string, expected: string): boolean {
  const candidateHash = createHmac("sha256", "financeiro-password-check")
    .update(candidate)
    .digest();
  const expectedHash = createHmac("sha256", "financeiro-password-check")
    .update(expected)
    .digest();
  return timingSafeEqual(candidateHash, expectedHash);
}

export const openFinanceUnauthorized = {
  error: "Autenticação necessária para acessar dados financeiros.",
};
