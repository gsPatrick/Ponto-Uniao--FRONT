/** 27/12/2026: ligado à API, Ganho só mostrava o mês de agora e dizia "Este é o primeiro mês". Na virada do mês, o ganho de antes sumiria da tela. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { ligarAparelho } from "../apoio/aparelho.js";

process.env.NEXT_PUBLIC_API = "sim"; ligarAparelho();
globalThis.document = Object.assign(new EventTarget(), { hidden: false, documentElement: { dataset: {} } });
Object.assign(window.location, { pathname: "/admin/ganho", replace: () => {} });
const { today } = await import("@/lib/missions"), agora = today().slice(0, 7), [a, m] = agora.split("-").map(Number), atras = (n) => { const d = new Date(a, m - 1 - n, 1); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`; };
const mes = (k, total) => ({ mes: k, missoes: total, antecipacoes: 0, quantas: 1, pedidos: 0, total }), pedidos = [];
globalThis.fetch = async (url) => { pedidos.push(String(url)); const h = String(url).includes("historico=sim"); return new Response(JSON.stringify({ total: 8, porMes: [mes(agora, 8)], previsto: { taxa: 1, missoes: 1 }, empresas: { itens: [], total: 0 }, ...(h && { historico: [mes(atras(3), 5), mes(atras(1), 6), mes(agora, 8)] }) }), { status: 200, headers: { "content-type": "application/json" } }); };
const { reads } = await import("@/services/live/acoes/admin-dinheiro");

test("os meses de antes aparecem, e o mês sem nada entra com zero", async () => {
  reads.gainOf(); await new Promise((r) => { setTimeout(r, 60); });
  assert.deepEqual(reads.gainOf().map((x) => [x.mes, x.total]), [[atras(3), 5], [atras(2), 0], [atras(1), 6], [agora, 8]]); assert.ok(pedidos.some((u) => u.includes("historico=sim")));
});
