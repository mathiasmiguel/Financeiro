import { createHmac } from "node:crypto";

interface AttemptWindow {
  attempts: number;
  resetAt: number;
}

interface RateLimitResult {
  allowed: boolean;
  available: boolean;
  retryAfterSeconds: number;
}

const MAX_ATTEMPTS = 5;
const WINDOW_SECONDS = 15 * 60;
const MAX_TRACKED_CLIENTS = 4096;
const attemptsByClient = new Map<string, AttemptWindow>();
const RATE_LIMIT_SCRIPT = `
local attempts = redis.call("INCR", KEYS[1])
if attempts == 1 then
  redis.call("EXPIRE", KEYS[1], ARGV[1])
end
local remaining = redis.call("TTL", KEYS[1])
if attempts > tonumber(ARGV[2]) then
  return {0, remaining}
end
return {1, remaining}
`;

function getClientKey(request: Request): string {
  const secret = process.env.APP_SESSION_SECRET;
  if (!secret) return "unknown";

  const realIp = request.headers.get("x-real-ip")?.trim();
  const clientIp = realIp || "unknown";
  return createHmac("sha256", secret).update(clientIp).digest("hex");
}

function pruneExpiredAttempts(now: number): void {
  for (const [client, window] of attemptsByClient) {
    if (window.resetAt <= now) attemptsByClient.delete(client);
  }
}

function consumeLocalAttempt(client: string): RateLimitResult {
  const now = Date.now();
  const current = attemptsByClient.get(client);

  if (current && current.resetAt > now && current.attempts >= MAX_ATTEMPTS) {
    return {
      allowed: false,
      available: true,
      retryAfterSeconds: Math.ceil((current.resetAt - now) / 1000),
    };
  }

  if (!current || current.resetAt <= now) {
    pruneExpiredAttempts(now);
    if (attemptsByClient.size >= MAX_TRACKED_CLIENTS) {
      const oldestClient = attemptsByClient.keys().next().value;
      if (oldestClient) attemptsByClient.delete(oldestClient);
    }
    attemptsByClient.set(client, {
      attempts: 1,
      resetAt: now + WINDOW_SECONDS * 1000,
    });
  } else {
    current.attempts += 1;
  }

  return { allowed: true, available: true, retryAfterSeconds: 0 };
}

function upstashConfig() {
  const url = process.env.UPSTASH_REDIS_REST_URL?.trim();
  const token = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();
  return url && token ? { url, token } : null;
}

async function sendUpstashCommand(
  command: string[],
  token: string,
  url: string,
): Promise<unknown> {
  const response = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: "Bearer " + token,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(command),
    signal: AbortSignal.timeout(3000),
    cache: "no-store",
  });
  if (!response.ok) throw new Error("Shared rate-limit store request failed.");

  const result = (await response.json()) as { result?: unknown };
  return result.result;
}

export async function consumeLoginAttempt(
  request: Request,
): Promise<RateLimitResult> {
  const client = getClientKey(request);
  const config = upstashConfig();

  if (!config) {
    if (process.env.NODE_ENV === "production") {
      return { allowed: false, available: false, retryAfterSeconds: 0 };
    }
    return consumeLocalAttempt(client);
  }

  try {
    const result = await sendUpstashCommand(
      [
        "EVAL",
        RATE_LIMIT_SCRIPT,
        "1",
        `financeiro:login:${client}`,
        String(WINDOW_SECONDS),
        String(MAX_ATTEMPTS),
      ],
      config.token,
      config.url,
    );
    if (
      !Array.isArray(result) ||
      typeof result[0] !== "number" ||
      typeof result[1] !== "number"
    ) {
      throw new Error("Shared rate-limit store returned an invalid response.");
    }
    return {
      allowed: result[0] === 1,
      available: true,
      retryAfterSeconds: Math.max(1, result[1]),
    };
  } catch {
    return { allowed: false, available: false, retryAfterSeconds: 0 };
  }
}

export async function clearLoginAttempts(request: Request): Promise<void> {
  const client = getClientKey(request);
  const config = upstashConfig();
  if (!config) {
    attemptsByClient.delete(client);
    return;
  }

  try {
    await sendUpstashCommand(
      ["DEL", `financeiro:login:${client}`],
      config.token,
      config.url,
    );
  } catch {
    // Login succeeded; a failed reset should not lock out the authenticated user.
  }
}
