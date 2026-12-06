import { z } from "zod";
import type {
  ConnectToken,
  ConnectTokenRequest,
  OpenFinanceAccount,
  OpenFinanceAccountType,
  OpenFinanceItem,
  OpenFinanceItemStatus,
  OpenFinanceProvider,
  OpenFinanceSyncSnapshot,
  OpenFinanceTransaction,
  OpenFinanceTransactionType,
  TransactionFilters,
} from "./types.js";

const PluggyListResponseSchema = z
  .object({
    results: z.array(z.unknown()),
    totalPages: z.number().int().nonnegative().optional(),
    next: z.string().nullable().optional(),
  })
  .passthrough();

const PluggyItemSchema = z
  .object({
    id: z.string(),
    connector: z
      .object({ name: z.string().optional() })
      .passthrough()
      .optional(),
    status: z.string().optional(),
    createdAt: z.string().optional(),
    updatedAt: z.string().optional(),
  })
  .passthrough();

const PluggyAccountSchema = z
  .object({
    id: z.string(),
    itemId: z.string(),
    name: z.string().optional(),
    type: z.string().optional(),
    subtype: z.string().optional(),
    balance: z.coerce.number().optional(),
    creditData: z
      .object({
        availableCreditLimit: z.coerce.number().optional(),
        creditLimit: z.coerce.number().optional(),
      })
      .passthrough()
      .optional(),
    currencyCode: z.string().optional(),
  })
  .passthrough();

const PluggyTransactionSchema = z
  .object({
    id: z.string(),
    accountId: z.string(),
    description: z.string().optional(),
    descriptionRaw: z.string().optional(),
    amount: z.coerce.number(),
    type: z.string().optional(),
    category: z
      .object({ description: z.string().optional() })
      .passthrough()
      .optional(),
    mcc: z.coerce.number().optional(),
    date: z.string().optional(),
    currencyCode: z.string().optional(),
  })
  .passthrough();

const AuthResponseSchema = z.object({
  apiKey: z.string().min(1),
});

const ConnectTokenResponseSchema = z.object({
  accessToken: z.string().min(1),
});

interface PluggyAdapterOptions {
  clientId: string;
  clientSecret: string;
  baseUrl?: string;
  fetcher?: typeof fetch;
  now?: () => number;
}

interface PluggyApiErrorBody {
  message?: string;
  error?: string;
}

function normalizeStatus(status?: string): OpenFinanceItemStatus {
  const normalized = status?.toUpperCase();
  switch (normalized) {
    case "UPDATED":
    case "LOGIN_ERROR":
    case "WAITING_USER_INPUT":
    case "OUTDATED":
    case "ERROR":
      return normalized;
    case "UPDATING":
    case "CREATED":
      return "PENDING";
    default:
      return "PENDING";
  }
}

function normalizeAccountType(
  type?: string,
  subtype?: string,
): OpenFinanceAccountType {
  const normalized = `${type ?? ""} ${subtype ?? ""}`.toUpperCase();
  if (normalized.includes("CREDIT")) return "CREDIT_CARD";
  if (normalized.includes("INVEST")) return "INVESTMENT";
  if (normalized.includes("SAVING")) return "SAVINGS";
  if (normalized.includes("CASH")) return "CASH";
  return "CHECKING";
}

function normalizeTransactionType(
  type: string | undefined,
  amount: number,
): OpenFinanceTransactionType {
  const normalized = type?.toUpperCase();
  if (normalized?.includes("TRANSFER")) return "TRANSFER";
  if (normalized?.includes("CREDIT") || normalized?.includes("INCOME")) {
    return "INCOME";
  }
  if (normalized?.includes("DEBIT") || normalized?.includes("EXPENSE")) {
    return "EXPENSE";
  }
  return amount < 0 ? "EXPENSE" : "INCOME";
}

function toIsoDate(value?: string): string {
  if (value == null) return new Date().toISOString();
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    throw new Error(`Pluggy returned an invalid date: ${value}`);
  }
  return date.toISOString();
}

function trimTrailingSlashes(value: string): string {
  let end = value.length;
  while (end > 0 && value.charCodeAt(end - 1) === 47) end -= 1;
  return value.slice(0, end);
}

export class PluggyAdapter implements OpenFinanceProvider {
  readonly source = "pluggy" as const;
  private readonly baseUrl: string;
  private readonly fetcher: typeof fetch;
  private readonly now: () => number;
  private apiKey?: string;
  private apiKeyExpiresAt = 0;
  private apiKeyRequest?: Promise<string>;

  constructor(private readonly options: PluggyAdapterOptions) {
    this.baseUrl = trimTrailingSlashes(
      options.baseUrl ?? "https://api.pluggy.ai",
    );
    this.fetcher = options.fetcher ?? globalThis.fetch;
    this.now = options.now ?? Date.now;
  }

  async createConnectToken(request: ConnectTokenRequest = {}): Promise<ConnectToken> {
    const body: Record<string, unknown> = {};
    if (request.itemId) body.itemId = request.itemId;
    const connectOptions: Record<string, unknown> = {};
    if (request.clientUserId) connectOptions.clientUserId = request.clientUserId;
    if (request.webhookUrl) connectOptions.webhookUrl = request.webhookUrl;
    if (request.oauthRedirectUri) {
      connectOptions.oauthRedirectUri = request.oauthRedirectUri;
    }
    if (request.avoidDuplicates != null) {
      connectOptions.avoidDuplicates = request.avoidDuplicates;
    }
    if (Object.keys(connectOptions).length > 0) body.options = connectOptions;

    const response = ConnectTokenResponseSchema.parse(
      await this.request("/connect_token", { method: "POST", body }),
    );
    return {
      accessToken: response.accessToken,
      expiresAt: new Date(this.now() + 30 * 60 * 1000).toISOString(),
    };
  }

  async listItems(): Promise<OpenFinanceItem[]> {
    const results = await this.listPageEndpoint("/items");
    return results.map((item) => {
      const parsed = PluggyItemSchema.parse(item);
      this.itemNames.set(parsed.id, parsed.connector?.name ?? "");
      return {
        id: parsed.id,
        connectorName: parsed.connector?.name ?? "Instituição financeira",
        status: normalizeStatus(parsed.status),
        createdAt: toIsoDate(parsed.createdAt),
        updatedAt: toIsoDate(parsed.updatedAt),
      };
    });
  }

  async listAccounts(itemId: string): Promise<OpenFinanceAccount[]> {
    if (!itemId.trim()) throw new Error("An itemId is required to list accounts.");
    const results = await this.listPageEndpoint("/accounts", { itemId });
    return results.map((account) => {
      const parsed = PluggyAccountSchema.parse(account);
      const parentItem = this.findCachedItemName(parsed.itemId);
      return {
        id: parsed.id,
        itemId: parsed.itemId,
        name: parsed.name ?? parentItem ?? "Conta",
        institution: parentItem ?? "",
        type: normalizeAccountType(parsed.type, parsed.subtype),
        balance: parsed.balance ?? 0,
        ...(parsed.creditData?.creditLimit != null
          ? { creditLimit: parsed.creditData.creditLimit }
          : {}),
        ...(parsed.creditData?.availableCreditLimit != null
          ? { availableCreditLimit: parsed.creditData.availableCreditLimit }
          : {}),
        currency: parsed.currencyCode ?? "BRL",
      };
    });
  }

  async listTransactions(
    accountId: string,
    filters: TransactionFilters = {},
  ): Promise<OpenFinanceTransaction[]> {
    if (!accountId.trim()) {
      throw new Error("An accountId is required to list transactions.");
    }

    const transactions: unknown[] = [];
    const visitedCursors = new Set<string>();
    let after: string | undefined;
    for (let pageNumber = 0; pageNumber < 1000; pageNumber += 1) {
      const query: Record<string, string | number> = {
        accountId,
        pageSize: 500,
      };
      if (filters.dateFrom) query.dateFrom = filters.dateFrom;
      if (filters.dateTo) query.dateTo = filters.dateTo;
      if (after) query.after = after;

      const result = PluggyListResponseSchema.parse(
        await this.request("/v2/transactions", { query }),
      );
      transactions.push(...result.results);
      if (!result.next) break;
      after = this.cursorFromNext(result.next);
      if (visitedCursors.has(after)) {
        throw new Error("Pluggy returned a repeated transaction cursor.");
      }
      visitedCursors.add(after);
      if (pageNumber === 999) {
        throw new Error("Pluggy transaction pagination exceeded 1000 pages.");
      }
    }

    return transactions.map((transaction) => {
      const parsed = PluggyTransactionSchema.parse(transaction);
      const amount = Math.abs(parsed.amount);
      return {
        id: parsed.id,
        accountId: parsed.accountId,
        description:
          parsed.description ?? parsed.descriptionRaw ?? "Transação sem descrição",
        amount,
        type: normalizeTransactionType(parsed.type, parsed.amount),
        categoryId: null,
        ...(parsed.mcc != null ? { mcc: parsed.mcc } : {}),
        occurredAt: toIsoDate(parsed.date),
        currency: parsed.currencyCode ?? "BRL",
      };
    });
  }

  async synchronize(): Promise<OpenFinanceSyncSnapshot> {
    const items = await this.listItems();
    const accountsByItem = await Promise.all(
      items.map(async (item) => this.listAccounts(item.id)),
    );
    const accounts = accountsByItem.flat();
    const transactionsByAccount = await Promise.all(
      accounts.map(async (account) => this.listTransactions(account.id)),
    );
    return {
      items,
      accounts,
      transactions: transactionsByAccount.flat(),
      syncedAt: new Date(this.now()).toISOString(),
    };
  }

  private itemNames = new Map<string, string>();

  private findCachedItemName(itemId: string): string | undefined {
    return this.itemNames.get(itemId);
  }

  private async listPageEndpoint(
    path: string,
    initialQuery: Record<string, string> = {},
  ): Promise<unknown[]> {
    const results: unknown[] = [];
    let page = 1;
    let totalPages = 1;
    do {
      const response = PluggyListResponseSchema.parse(
        await this.request(path, {
          query: { ...initialQuery, page, pageSize: 500 },
        }),
      );
      results.push(...response.results);
      totalPages = response.totalPages ?? page;
      page += 1;
      if (page > 1000) {
        throw new Error(`Pluggy pagination for ${path} exceeded 1000 pages.`);
      }
    } while (page <= totalPages);
    return results;
  }

  private cursorFromNext(next: string): string {
    let nextUrl: URL;
    try {
      nextUrl = new URL(next, this.baseUrl);
    } catch {
      return next;
    }
    if (nextUrl.origin !== new URL(this.baseUrl).origin) {
      throw new Error("Pluggy returned a transaction cursor for another host.");
    }
    return nextUrl.searchParams.get("after") ?? next;
  }

  private async request(
    path: string,
    options: {
      method?: "GET" | "POST";
      body?: Record<string, unknown>;
      query?: Record<string, string | number>;
    } = {},
  ): Promise<unknown> {
    const apiKey = await this.getApiKey();
    const url = new URL(`${this.baseUrl}${path}`);
    for (const [key, value] of Object.entries(options.query ?? {})) {
      url.searchParams.set(key, String(value));
    }
    const response = await this.fetcher(url, {
      method: options.method ?? "GET",
      headers: {
        "X-API-KEY": apiKey,
        ...(options.body ? { "Content-Type": "application/json" } : {}),
      },
      ...(options.body ? { body: JSON.stringify(options.body) } : {}),
    });
    const responseBody: unknown = await response.json().catch(() => null);
    if (!response.ok) {
      const details =
        typeof responseBody === "object" && responseBody !== null
          ? (responseBody as PluggyApiErrorBody)
          : undefined;
      throw new Error(
        `Pluggy request failed (${response.status}): ${
          details?.message ?? details?.error ?? response.statusText
        }`,
      );
    }
    return responseBody;
  }

  private async getApiKey(): Promise<string> {
    if (this.apiKey && this.apiKeyExpiresAt > this.now()) return this.apiKey;
    if (this.apiKeyRequest) return this.apiKeyRequest;

    this.apiKeyRequest = (async () => {
      const response = await this.fetcher(`${this.baseUrl}/auth`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          clientId: this.options.clientId,
          clientSecret: this.options.clientSecret,
        }),
      });
      const responseBody: unknown = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(`Pluggy authentication failed (${response.status}).`);
      }
      const parsed = AuthResponseSchema.parse(responseBody);
      this.apiKey = parsed.apiKey;
      this.apiKeyExpiresAt = this.now() + 110 * 60 * 1000;
      return parsed.apiKey;
    })();

    try {
      return await this.apiKeyRequest;
    } finally {
      this.apiKeyRequest = undefined;
    }
  }
}
