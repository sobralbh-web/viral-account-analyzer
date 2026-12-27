import test from "node:test";
import assert from "node:assert/strict";
import { accounts, videos } from "../data.js";

test("contas possuem dados essenciais", () => {
  for (const account of accounts) {
    assert.ok(account.name);
    assert.ok(account.followers >= 0);
    assert.ok(account.engagement >= 0);
  }
});

test("ranking viral ordena pela pontuacao", () => {
  const ranking = [...videos].sort((a,b) => b.score-a.score);
  assert.equal(ranking[0].score, 98);
});
