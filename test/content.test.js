import test from "node:test";
import assert from "node:assert/strict";
import { optimizePost } from "../content.js";

test("gera conteudo otimizado com tres variantes", () => {
  const result = optimizePost({
    title:"Como transformar um dashboard",
    platform:"TikTok",
    caption:"Um tutorial rapido com dicas praticas"
  });

  assert.equal(result.variants.length, 3);
  assert.ok(result.hook.includes("Pare agora"));
  assert.ok(result.caption.includes("#fyp"));
  assert.ok(result.viralScore >= 52);
});

test("gera hashtags adequadas ao YouTube", () => {
  const result = optimizePost({
    title:"Tutorial de CSS",
    platform:"YouTube",
    caption:"Aprenda de forma direta"
  });
  assert.ok(result.hashtags.includes("#shorts"));
  assert.ok(result.script.includes("Call-to-action"));
});
