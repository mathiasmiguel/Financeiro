export type OpenFinanceItemStatus =
  | "UPDATED"
  | "LOGIN_ERROR"
  | "WAITING_USER_INPUT"
  | "OUTDATED"
  | "ERROR"
  | "PENDING";

export type OpenFinanceAccountType =
  | "CHECKING"
  | "SAVINGS"
  | "CREDIT_CARD"
  | "CASH"
  | "INVESTMENT";

export type OpenFinanceTransactionType = "INCOME" | "EXPENSE" | "TRANSFER";

export interface OpenFinanceItem {
  id: string;
  connectorName: string;
  status: OpenFinanceItemStatus;
  createdAt: string;
  updatedAt: string;
}

export interface OpenFinanceAccount {
  id: string;
  itemId: string;
  name: string;
  institution: string;
  type: OpenFinanceAccountType;
  balance: number;
  creditLimit?: number;
  availableCreditLimit?: number;
  currency: string;
}

export interface OpenFinanceTransaction {
  id: string;
  accountId: string;
  description: string;
  amount: number;
  type: OpenFinanceTransactionType;
  categoryId: string | null;
  mcc?: number;
  occurredAt: string;
  currency: string;
}

export interface ConnectTokenRequest {
  itemId?: string;
  clientUserId?: string;
  webhookUrl?: string;
  oauthRedirectUri?: string;
  avoidDuplicates?: boolean;
}

export interface ConnectToken {
  accessToken: string;
  expiresAt: string;
}

export interface TransactionFilters {
  dateFrom?: string;
  dateTo?: string;
}

export interface OpenFinanceSyncSnapshot {
  items: OpenFinanceItem[];
  accounts: OpenFinanceAccount[];
  transactions: OpenFinanceTransaction[];
  syncedAt: string;
}

export interface OpenFinanceProvider {
  readonly source: "pluggy" | "mock";
  createConnectToken(request?: ConnectTokenRequest): Promise<ConnectToken>;
  listItems(): Promise<OpenFinanceItem[]>;
  listAccounts(itemId: string): Promise<OpenFinanceAccount[]>;
  listTransactions(
    accountId: string,
    filters?: TransactionFilters,
  ): Promise<OpenFinanceTransaction[]>;
  synchronize(): Promise<OpenFinanceSyncSnapshot>;
}
