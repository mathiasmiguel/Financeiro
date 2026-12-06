import { createHmac, scrypt, timingSafeEqual } from "node:crypto";
import type { NextResponse } from "next/server";

const SESSION_COOKIE = "financeiro_session";
const SESSION_DURATION_SECONDS = 60 * 60 * 24;

function sessionSecret(): string | undefined {
  return process.env.APP_SESSION_SECRET;
}

function sign(payload: string, secret: string): string {
  return createHmac("sha256", secret).update(payload).digest("hex");
}

export function getSessionExpiration(request: Request): number | null {
  const secret = sessionSecret();
  if (!secret) return null;
  const cookie = request.headers
    .get("cookie")
    ?.split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${SESSION_COOKIE}=`))
    ?.slice(SESSION_COOKIE.length + 1);
  if (!cookie) return null;

  let decodedCookie: string;
  try {
    decodedCookie = decodeURIComponent(cookie);
  } catch {
    return null;
  }
  const [payload, signature] = decodedCookie.split(".");
  if (!payload || !signature) return null;
  const [userId, expiration] = payload.split("|");
  const expirationSeconds = Number(expiration);
  if (
    userId !== "financeiro-single-user" ||
    !Number.isSafeInteger(expirationSeconds) ||
    expirationSeconds <= Math.floor(Date.now() / 1000)
  ) {
    return null;
  }
  const expected = sign(payload, secret);
  const expectedHash = createHmac("sha256", secret).update(expected).digest();
  const receivedHash = createHmac("sha256", secret).update(signature).digest();
  return timingSafeEqual(expectedHash, receivedHash)
    ? expirationSeconds * 1000
    : null;
}

export function hasValidSession(request: Request): boolean {
  return getSessionExpiration(request) !== null;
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

function derivePasswordHash(password: string, salt: string): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(password, salt, 64, (error, key) => {
      if (error) reject(error);
      else resolve(key);
    });
  });
}

export async function passwordsMatch(
  candidate: string,
  expected: string,
): Promise<boolean> {
  const salt = sessionSecret();
  if (!salt) return false;
  const [candidateHash, expectedHash] = await Promise.all([
    derivePasswordHash(candidate, salt),
    derivePasswordHash(expected, salt),
  ]);
  return timingSafeEqual(candidateHash, expectedHash);
}

export const openFinanceUnauthorized = {
  error: "Autenticação necessária para acessar dados financeiros.",
};
