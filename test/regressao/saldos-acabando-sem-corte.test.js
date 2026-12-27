/** 27/12/2026: Saldos, em "Acabando", lia só as 100 primeiras unidades com saldo baixo. As outras sumiam da lista e perdiam o aviso. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { ligarAparelho } from "../apoio/aparelho.js";

process.env.NEXT_PUBLIC_API = "sim"; ligarAparelho();
globalThis.document = Object.assign(new EventTarget(), { hidden: false, documentElement: { dataset: {} } });
Object.assign(window.location, { pathname: "/admin/saldos", replace: () => {} });
const TOTAL = 230;
globalThis.fetch = async (url) => {
  const from = Number(new URL(url, "http://x").searchParams.get("cursor") ?? 0), itens = String(url).includes("saldos-baixos") ? Array.from({ length: Math.min(100, TOTAL - from) }, (_, i) => ({ empresa: { id: `e${from + i}`, nome: "Loja" }, unidade: { id: `u${from + i}`, nome: "Centro" }, saldo: 5, reservado: 0 })) : [];
  return new Response(JSON.stringify({ minimo: 200, empresas: TOTAL, itens, total: itens.length ? TOTAL : 0, proximo: itens.length && from + 100 < TOTAL ? String(from + 100) : null }), { status: 200, headers: { "content-type": "application/json" } });
};
const { reads } = await import("@/services/live/acoes/admin-dinheiro");
test("todas as unidades acabando chegam à lista", async () => {
  reads.lowNow(); await new Promise((r) => { setTimeout(r, 120); });
  assert.equal(new Set(reads.lowNow().itens.map((x) => x.unidade.id)).size, TOTAL);
});
