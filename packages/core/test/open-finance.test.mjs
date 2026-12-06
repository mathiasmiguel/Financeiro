import assert from "node:assert/strict";
import test from "node:test";
import {
  createOpenFinanceProvider,
  MockOpenFinanceProvider,
  PluggyAdapter,
} from "../dist/services/open-finance/index.js";
import { openFinanceQueryKeys } from "../dist/hooks/index.js";

const fixedNow = new Date("2026-12-06T12:00:00.000Z");

test("selects the mock automatically when Pluggy credentials are absent", () => {
  const provider = createOpenFinanceProvider({
    environment: {},
    mock: { now: () => fixedNow, seed: 1 },
  });
  assert.ok(provider instanceof MockOpenFinanceProvider);
});

test("rejects incomplete Pluggy credentials instead of silently mocking", () => {
  assert.throws(
    () =>
      createOpenFinanceProvider({
        environment: { PLUGGY_CLIENT_ID: "client-id" },
      }),
    /must both be configured/,
  );
});

test("selects Pluggy when both server credentials are configured", () => {
  const provider = createOpenFinanceProvider({
    environment: {
      PLUGGY_CLIENT_ID: "client-id",
      PLUGGY_CLIENT_SECRET: "client-secret",
    },
  });
  assert.ok(provider instanceof PluggyAdapter);
});

test("query keys isolate the same data between user scopes", () => {
  assert.notDeepEqual(
    openFinanceQueryKeys.items("pluggy", "user-1"),
    openFinanceQueryKeys.items("pluggy", "user-2"),
  );
});

test("mock creates Brazilian accounts and categorized transactions for 60 days", async () => {
  const provider = new MockOpenFinanceProvider({
    now: () => fixedNow,
    seed: 123,
  });
  const { items, accounts, transactions } = await provider.synchronize();
  const oldest = Math.min(
    ...transactions.map((transaction) => new Date(transaction.occurredAt).getTime()),
  );

  assert.deepEqual(
    items.map((item) => item.connectorName),
    ["Nubank", "Itaú", "Banco do Brasil"],
  );
  assert.equal(accounts.length, 4);
  assert.equal(accounts.find((account) => account.type === "CREDIT_CARD").creditLimit, 12000);
  assert.ok(transactions.length >= 180);
  assert.ok(oldest >= fixedNow.getTime() - 60 * 24 * 60 * 60 * 1000);
  assert.ok(transactions.every((transaction) => transaction.categoryId));
  assert.ok(
    new Set(transactions.map((transaction) => transaction.categoryId)).size >= 5,
  );
  assert.equal(
    (await provider.listTransactions(accounts[0].id)).length,
    transactions.filter((transaction) => transaction.accountId === accounts[0].id)
      .length,
  );
});

test("Pluggy adapter authenticates, paginates, maps data and creates connect tokens", async () => {
  const requests = [];
  const fetcher = async (input, init = {}) => {
    const url = new URL(String(input));
    requests.push({ url, init });
    if (url.pathname === "/auth") {
      return Response.json({ apiKey: "api-key" });
    }
    if (url.pathname === "/connect_token") {
      return Response.json({ accessToken: "connect-token" });
    }
    if (url.pathname === "/items") {
      return Response.json({
        page: Number(url.searchParams.get("page")),
        totalPages: 2,
        results:
          url.searchParams.get("page") === "1"
            ? [
                {
                  id: "item-1",
                  connector: { name: "Banco Exemplo" },
                  status: "UPDATED",
                  createdAt: "2026-01-01",
                },
              ]
            : [
                {
                  id: "item-2",
                  connector: { name: "Outro Banco" },
                  status: "LOGIN_ERROR",
                },
              ],
      });
    }
    if (url.pathname === "/accounts") {
      return Response.json({
        totalPages: 1,
        results: [
          {
            id: "account-1",
            itemId: "item-1",
            name: "Conta corrente",
            type: "BANK",
            subtype: "CHECKING_ACCOUNT",
            balance: 1500,
            currencyCode: "BRL",
          },
        ],
      });
    }
    if (url.pathname === "/v2/transactions") {
      if (!url.searchParams.has("after")) {
        return Response.json({
          results: [
            {
              id: "transaction-1",
              accountId: "account-1",
              description: "Mercado",
              amount: -42.5,
              type: "DEBIT",
              date: "2026-12-01",
            },
          ],
          next: "https://api.pluggy.ai/v2/transactions?after=second-page",
        });
      }
      return Response.json({
        results: [
          {
            id: "transaction-2",
            accountId: "account-1",
            description: "Salário",
            amount: 3500,
            type: "CREDIT",
            date: "2026-12-02",
          },
        ],
        next: null,
      });
    }
    throw new Error(`Unexpected request: ${url}`);
  };

  const provider = new PluggyAdapter({
    clientId: "client-id",
    clientSecret: "client-secret",
    fetcher,
    now: () => fixedNow.getTime(),
  });
  const items = await provider.listItems();
  const accounts = await provider.listAccounts("item-1");
  const transactions = await provider.listTransactions("account-1");
  const token = await provider.createConnectToken({
    itemId: "item-1",
    clientUserId: "user-1",
  });

  assert.equal(items.length, 2);
  assert.equal(items[1].status, "LOGIN_ERROR");
  assert.equal(accounts[0].institution, "Banco Exemplo");
  assert.equal(transactions.length, 2);
  assert.equal(transactions[0].type, "EXPENSE");
  assert.equal(transactions[0].amount, 42.5);
  assert.equal(transactions[1].type, "INCOME");
  assert.equal(token.accessToken, "connect-token");
  assert.equal(
    requests.filter((request) => request.url.pathname === "/auth").length,
    1,
  );
  assert.equal(
    requests.find((request) => request.url.pathname === "/auth").init.method,
    "POST",
  );
  assert.equal(
    requests.find(
      (request) => request.url.pathname === "/v2/transactions" &&
        request.url.searchParams.has("after"),
    ).url.searchParams.get("after"),
    "second-page",
  );
  assert.ok(
    requests
      .filter((request) => request.url.pathname !== "/auth")
      .every((request) => request.init.headers["X-API-KEY"] === "api-key"),
  );
  assert.deepEqual(
    JSON.parse(
      requests.find((request) => request.url.pathname === "/connect_token").init
        .body,
    ),
    { itemId: "item-1", options: { clientUserId: "user-1" } },
  );
});
