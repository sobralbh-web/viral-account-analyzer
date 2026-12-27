import test from "node:test";
import assert from "node:assert/strict";
import { isValidSchedule } from "../scheduling.js";

test("aceita um agendamento completo", () => {
  assert.equal(isValidSchedule({
    title:"Lancamento",
    account:"codewithleo",
    platform:"TikTok",
    scheduledAt:"2026-12-30T18:00:00.000Z",
    caption:"Assista ao tutorial"
  }), true);
});

test("rejeita plataforma e data invalidas", () => {
  assert.equal(isValidSchedule({
    title:"Lancamento",
    account:"codewithleo",
    platform:"LinkedIn",
    scheduledAt:"data-invalida",
    caption:""
  }), false);
});
