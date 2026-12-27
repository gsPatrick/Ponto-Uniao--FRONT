/** 27/12/2026: Ganho lia só as 100 primeiras empresas do mês: a tela dizia "em 100 empresas" com 293 no banco, e a planilha saía pela metade. Enquanto carregava, dizia "em 0 empresas" e "Nada com '' aqui". */
import assert from "node:assert/strict";
import { test } from "node:test";
import { ligarAparelho } from "../apoio/aparelho.js";

process.env.NEXT_PUBLIC_API = "sim"; ligarAparelho();
globalThis.document = Object.assign(new EventTarget(), { hidden: false, documentElement: { dataset: {} } });
Object.assign(window.location, { pathname: "/admin/ganho", replace: () => {} });
const { today } = await import("@/lib/missions"), { joinMonths } = await import("@/lib/admin/money"), mes = today().slice(0, 7), TOTAL = 293, m = { mes, missoes: 293, antecipacoes: 0, quantas: 293, pedidos: 0, total: 293 };
globalThis.fetch = async (url) => {
  const from = Number(new URL(url, "http://x").searchParams.get("cursor") ?? 0), itens = Array.from({ length: Math.min(100, TOTAL - from) }, (_, i) => ({ id: `e${from + i}`, nome: `Loja ${from + i}`, missoes: 1, base: 10, taxa: 1 }));
  return new Response(JSON.stringify({ total: 293, porMes: [m], historico: [m], previsto: { taxa: 0, missoes: 0 }, empresas: { itens, total: TOTAL } }), { status: 200, headers: { "content-type": "application/json" } });
};
const { reads } = await import("@/services/live/acoes/admin-dinheiro"), espera = () => new Promise((r) => { setTimeout(r, 60); });

test("vêm todas as empresas, e antes disso a tela sabe que ainda faltam", async () => {
  reads.gainOf(); await espera();
  assert.equal(joinMonths(reads.gainOf()).empresas, null, "sem nenhuma parte"); await espera();
  assert.equal(joinMonths(reads.gainOf()).empresas, null, "só com a primeira parte"); await espera();
  const { empresas } = joinMonths(reads.gainOf()); assert.equal(empresas.length, TOTAL); assert.equal(new Set(empresas.map((e) => e.id)).size, TOTAL);
});
