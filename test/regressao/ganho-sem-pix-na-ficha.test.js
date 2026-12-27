/** 27/12/2026: a ficha dizia "Para receber: nada agora" com três ganhos confirmados, porque só contava o que já estava na fila do Pix. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { ligarAparelho } from "../apoio/aparelho.js";

process.env.NEXT_PUBLIC_API = "sim"; ligarAparelho();
globalThis.document = Object.assign(new EventTarget(), { hidden: false, documentElement: { dataset: {} } });
Object.assign(window.location, { pathname: "/admin/pessoas", replace: () => {} });
const g = (n, extra) => ({ id: `m${n}`, ganho: `g${n}`, role: "caixa", place: "Loja", date: "2026-12-21", pay: 80, ...extra });
globalThis.fetch = async (url) => new Response(JSON.stringify(String(url).includes("/dinheiro/ganhos") ? { itens: [g(1), g(2), g(3, { retido: true }), g(4, { pix: "p1" })], total: 4 } : { itens: [], total: 0 }), { headers: { "content-type": "application/json" } });
const { reads } = await import("@/services/live/acoes/admin-pessoas");

test("o ganho confirmado entra na ficha; o retido e o que já saiu em Pix, não", async () => {
  reads.fichaOf("c1"); await new Promise((r) => { setTimeout(r, 80); });
  assert.equal(reads.fichaOf("c1").semPix, 160);
});
