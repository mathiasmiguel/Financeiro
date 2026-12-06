import { categorizeTransaction } from "../../categories.js";
import type { CategoryRule } from "../../categories.js";
import type {
  ConnectToken,
  ConnectTokenRequest,
  OpenFinanceAccount,
  OpenFinanceItem,
  OpenFinanceProvider,
  OpenFinanceSyncSnapshot,
  OpenFinanceTransaction,
  OpenFinanceTransactionType,
  TransactionFilters,
} from "./types.js";

const DAY_IN_MILLISECONDS = 24 * 60 * 60 * 1000;

const mockItems: OpenFinanceItem[] = [
  {
    id: "mock-nubank",
    connectorName: "Nubank",
    status: "UPDATED",
    createdAt: "",
    updatedAt: "",
  },
  {
    id: "mock-itau",
    connectorName: "Itaú",
    status: "UPDATED",
    createdAt: "",
    updatedAt: "",
  },
  {
    id: "mock-bb",
    connectorName: "Banco do Brasil",
    status: "UPDATED",
    createdAt: "",
    updatedAt: "",
  },
];

const mockAccounts: OpenFinanceAccount[] = [
  {
    id: "mock-account-nubank",
    itemId: "mock-nubank",
    name: "Conta Nubank",
    institution: "Nubank",
    type: "CHECKING",
    balance: 5820.35,
    currency: "BRL",
  },
  {
    id: "mock-account-nubank-credit",
    itemId: "mock-nubank",
    name: "Cartão Nubank",
    institution: "Nubank",
    type: "CREDIT_CARD",
    balance: 3480.75,
    creditLimit: 12000,
    availableCreditLimit: 8519.25,
    currency: "BRL",
  },
  {
    id: "mock-account-itau",
    itemId: "mock-itau",
    name: "Poupança Itaú",
    institution: "Itaú",
    type: "SAVINGS",
    balance: 12340.8,
    currency: "BRL",
  },
  {
    id: "mock-account-bb",
    itemId: "mock-bb",
    name: "Conta Banco do Brasil",
    institution: "Banco do Brasil",
    type: "CHECKING",
    balance: 3675.1,
    currency: "BRL",
  },
];

const categoryRules: CategoryRule[] = [
  { id: "housing", categoryId: "moradia", keyword: "aluguel", priority: 10 },
  { id: "food-market", categoryId: "alimentacao", keyword: "mercado", priority: 10 },
  { id: "food-meal", categoryId: "alimentacao", keyword: "restaurante", priority: 10 },
  { id: "food-coffee", categoryId: "alimentacao", keyword: "padaria", priority: 10 },
  { id: "transport-ride", categoryId: "transporte", keyword: "uber", priority: 10 },
  { id: "transport-gas", categoryId: "transporte", keyword: "posto", priority: 10 },
  { id: "health", categoryId: "saude", keyword: "farmacia", priority: 10 },
  { id: "subscriptions", categoryId: "assinaturas", keyword: "streaming", priority: 10 },
  { id: "leisure", categoryId: "lazer", keyword: "cinema", priority: 10 },
  { id: "income", categoryId: "renda", keyword: "salario", priority: 10 },
  { id: "transfer", categoryId: "transferencias", keyword: "pix", priority: 10 },
].map((rule) => ({ ...rule, active: true }));

const transactionsByCategory: Array<{
  description: string;
  amount: number;
  category: string;
  type: OpenFinanceTransactionType;
  mcc?: number;
}> = [
  { description: "Mercado Pão de Açúcar", amount: 140, category: "alimentacao", type: "EXPENSE", mcc: 5411 },
  { description: "Restaurante Sabor Brasileiro", amount: 58, category: "alimentacao", type: "EXPENSE", mcc: 5812 },
  { description: "Padaria Pão Quente", amount: 22, category: "alimentacao", type: "EXPENSE", mcc: 5462 },
  { description: "Uber mobilidade", amount: 26, category: "transporte", type: "EXPENSE", mcc: 4121 },
  { description: "Posto Ipiranga", amount: 190, category: "transporte", type: "EXPENSE", mcc: 5541 },
  { description: "Farmácia São João", amount: 48, category: "saude", type: "EXPENSE", mcc: 5912 },
  { description: "Serviço de streaming", amount: 39.9, category: "assinaturas", type: "EXPENSE" },
  { description: "Cinema Shopping", amount: 72, category: "lazer", type: "EXPENSE", mcc: 7832 },
  { description: "Salário mensal", amount: 4600, category: "renda", type: "INCOME" },
  { description: "Transferência Pix recebida", amount: 125, category: "transferencias", type: "TRANSFER" },
  { description: "Aluguel residencial", amount: 1550, category: "moradia", type: "EXPENSE", mcc: 6513 },
];

function seededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 0x1_0000_0000;
  };
}

export interface MockProviderOptions {
  now?: () => Date;
  seed?: number;
}

export class MockOpenFinanceProvider implements OpenFinanceProvider {
  readonly source = "mock" as const;
  private readonly now: () => Date;
  private readonly transactions: OpenFinanceTransaction[];

  constructor(options: MockProviderOptions = {}) {
    this.now = options.now ?? (() => new Date());
    this.transactions = this.createTransactions(options.seed ?? 2026);
  }

  async createConnectToken(_request: ConnectTokenRequest = {}): Promise<ConnectToken> {
    const createdAt = this.now();
    return {
      accessToken: "mock-connect-token",
      expiresAt: new Date(createdAt.getTime() + 30 * 60 * 1000).toISOString(),
    };
  }

  async listItems(): Promise<OpenFinanceItem[]> {
    const now = this.now().toISOString();
    return mockItems.map((item) => ({
      ...item,
      createdAt: new Date(new Date(now).getTime() - 60 * DAY_IN_MILLISECONDS).toISOString(),
      updatedAt: now,
    }));
  }

  async listAccounts(itemId?: string): Promise<OpenFinanceAccount[]> {
    if (!itemId) return mockAccounts.map((account) => ({ ...account }));
    return mockAccounts
      .filter((account) => account.itemId === itemId)
      .map((account) => ({ ...account }));
  }

  async listTransactions(
    accountId: string,
    filters: TransactionFilters = {},
  ): Promise<OpenFinanceTransaction[]> {
    const from = filters.dateFrom ? new Date(filters.dateFrom).getTime() : -Infinity;
    const to = filters.dateTo ? new Date(filters.dateTo).getTime() : Infinity;
    return this.transactions
      .filter((transaction) => {
        const time = new Date(transaction.occurredAt).getTime();
        return transaction.accountId === accountId && time >= from && time <= to;
      })
      .map((transaction) => ({ ...transaction }));
  }

  async synchronize(): Promise<OpenFinanceSyncSnapshot> {
    const items = await this.listItems();
    const accounts = await this.listAccounts();
    return {
      items,
      accounts,
      transactions: this.transactions.map((transaction) => ({ ...transaction })),
      syncedAt: this.now().toISOString(),
    };
  }

  private createTransactions(seed: number): OpenFinanceTransaction[] {
    const random = seededRandom(seed);
    const now = this.now();
    const transactions: OpenFinanceTransaction[] = [];
    for (let dayOffset = 0; dayOffset < 60; dayOffset += 1) {
      for (let accountIndex = 0; accountIndex < mockAccounts.length; accountIndex += 1) {
        const day = new Date(
          now.getTime() - dayOffset * DAY_IN_MILLISECONDS - Math.floor(random() * 12) * 60 * 60 * 1000,
        );
        const dailyCount = 1 + Math.floor(random() * 3);
        for (let index = 0; index < dailyCount; index += 1) {
          const transaction = transactionsByCategory[
            Math.floor(random() * transactionsByCategory.length)
          ]!;
          const description = transaction.description;
          const categoryId = categorizeTransaction({ description, mcc: transaction.mcc }, categoryRules);
          const amount = transaction.amount * (0.75 + random() * 0.5);
          transactions.push({
            id: `mock-tx-${accountIndex}-${dayOffset}-${index}`,
            accountId: mockAccounts[accountIndex]!.id,
            description,
            amount: Math.round(amount * 100) / 100,
            type: transaction.type,
            categoryId,
            ...(transaction.mcc != null ? { mcc: transaction.mcc } : {}),
            occurredAt: day.toISOString(),
            currency: "BRL",
          });
        }
      }
    }
    return transactions.sort(
      (left, right) =>
        new Date(right.occurredAt).getTime() - new Date(left.occurredAt).getTime(),
    );
  }
}
