import assert from "node:assert/strict";
import test from "node:test";
import { categorizeTransaction } from "../dist/index.js";

const rules = [
  { id: "food", categoryId: "food", keyword: "mercado", priority: 1 },
  { id: "transport", categoryId: "transport", mcc: 4121, priority: 1 },
  { id: "inactive", categoryId: "inactive", keyword: "mercado", active: false },
];

test("matches keywords without case or accent sensitivity", () => {
  assert.equal(
    categorizeTransaction({ description: "Mercádo Central" }, rules),
    "food",
  );
});

test("prefers an MCC rule over a keyword rule at equal priority", () => {
  assert.equal(
    categorizeTransaction(
      { description: "Mercado Central", mcc: 4121 },
      rules,
    ),
    "transport",
  );
});

test("ignores inactive rules and returns null when nothing matches", () => {
  assert.equal(
    categorizeTransaction({ description: "Other store" }, rules),
    null,
  );
});
