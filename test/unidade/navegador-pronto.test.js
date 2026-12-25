/** Troca só o navegador que não responde, uma vez, e deixa anotado. */
import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { ANOTADO, navegadorPronto } from "../apoio/navegador-pronto.mjs";

const bom = () => ({ newContext: async () => ({ close: async () => {} }), close: async () => {} }), travado = () => ({ newContext: () => new Promise(() => {}), close: () => new Promise(() => {}) });
const pastaDe = (t) => { const p = mkdtempSync(join(tmpdir(), "ponto-navegador-")); t.after(() => rmSync(p, { recursive: true })); return p; };
test("navegador que responde fica, e nada é anotado", async (t) => {
  const pasta = pastaDe(t), b = bom();
  assert.equal(await navegadorPronto(b, () => assert.fail("não devia abrir outro"), { pasta, limite: 50 }), b); assert.equal(existsSync(join(pasta, ANOTADO)), false);
});
test("navegador travado é trocado uma vez e anotado; o segundo travado é erro", async (t) => {
  const pasta = pastaDe(t), b = bom();
  assert.equal(await navegadorPronto(travado(), async () => b, { pasta, limite: 50 }), b); assert.match(readFileSync(join(pasta, ANOTADO), "utf8"), /não respondeu/);
  await assert.rejects(navegadorPronto(travado(), async () => travado(), { pasta, limite: 50 }), /não respondeu/);
});
