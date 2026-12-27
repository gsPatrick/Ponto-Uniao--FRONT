/** Com muitos dados o painel cortava em 5.000 linhas sem avisar e lia uma parte depois da outra. Aqui: vem tudo, na ordem, poucas partes de cada vez; e a lista que cresce para sempre só pede o que está na tela. */
import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { ligarAparelho } from "../apoio/aparelho.js";

process.env.NEXT_PUBLIC_API = "sim"; ligarAparelho();
globalThis.document = Object.assign(new EventTarget(), { hidden: false, documentElement: { dataset: {} } });
Object.assign(window.location, { pathname: "/admin/pix", replace: () => {} });
const { fetchAll, forgetPeeks } = await import("../../services/live/espiar.js"), { longOf } = await import("../../services/live/painel.js");
let total, pedidos, juntos, maior, cresce, chaves;
const json = (c) => new Response(JSON.stringify(c), { status: 200, headers: { "content-type": "application/json" } });
globalThis.fetch = async (url) => {
  const q = new URL(url, "http://x").searchParams, de = Number(q.get("cursor") || 0), ate = Math.min(total, de + 100); pedidos.push(de); juntos += 1; maior = Math.max(maior, juntos);
  await new Promise((r) => { setTimeout(r, (de / 100) % 3); }); juntos -= 1;
  if (cresce && de >= 200) total = cresce;
  return json({ itens: Array.from({ length: Math.max(0, ate - de) }, (_, i) => ({ id: `n${de + i}` })), total, proximo: ate < total ? (chaves ? `k${ate}` : String(ate)) : null });
};
beforeEach(() => { forgetPeeks(); pedidos = []; juntos = maior = 0; cresce = chaves = null; });
const espera = () => new Promise((r) => { setTimeout(r, 20); });

test("6.230 linhas: vêm todas, na ordem, sem repetir e com poucos pedidos ao mesmo tempo", async () => {
  total = 6230; const r = await fetchAll("admin", "/equipe/x?limite=100");
  assert.equal(r.itens.length, 6230); assert.ok(r.itens.every((x, i) => x.id === `n${i}`)); assert.equal(r.proximo, null); assert.equal(pedidos.length, 63); assert.ok(maior > 1 && maior <= 5, `${maior} juntos`);
});
test("a lista que cresce enquanto é lida não perde o fim", async () => { total = 250; cresce = 330; const r = await fetchAll("admin", "/equipe/x?limite=100"); assert.ok(r.itens.length >= 300, `${r.itens.length}`); });
test("vazia e de uma parte só: um pedido", async () => { for (const n of [0, 40, 100]) { total = n; pedidos = []; assert.equal((await fetchAll("admin", "/equipe/x?limite=100")).itens.length, n); assert.equal(pedidos.length, 1); } });
test("lista longa: diz o total, pede só a parte da tela, e guarda o que já abriu", async () => {
  total = 11882; const L = longOf((q) => `/equipe/x?${q}`, (x) => ({ ...x, nome: x.id }));
  assert.equal(L.now(""), null, "ainda não chegou"); await espera(); const r = L.now("");
  assert.equal(r.itens.length, 11882); assert.deepEqual(pedidos, [0]); assert.equal(r.itens.slice(0, 12).length, 12); assert.equal(pedidos.length, 1);
  assert.equal(r.itens.slice(9996, 10008).length, 0); await espera(); assert.deepEqual(L.now("").itens.slice(9996, 10008).map((x) => x.nome), Array.from({ length: 12 }, (_, i) => `n${9996 + i}`)); assert.deepEqual(pedidos, [0, 9900, 10000]);
  assert.equal(L.known("n10000").nome, "n10000"); assert.equal(L.now("").itens.slice(0, 1)[0], L.known("n0"), "o mesmo objeto enquanto nada muda");
});
