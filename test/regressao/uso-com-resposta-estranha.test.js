/** 27/12/2026: na página Uso do aplicativo, número vazio da API derrubaria a tela, e um erro ficaria em "Buscando os números" para sempre. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { ligarAparelho } from "../apoio/aparelho.js";

process.env.NEXT_PUBLIC_API = "sim"; ligarAparelho();
globalThis.document = Object.assign(new EventTarget(), { hidden: false, documentElement: { dataset: {} } });
Object.assign(window.location, { pathname: "/admin/uso", replace: () => {} });
const RUIM = { total: null, instalado: "x", telas: [null, { area: "autonomo", tela: "inicio", vezes: null }, { area: "autonomo", tela: "nova-tela", vezes: 3 }, { tela: null, vezes: 9 }], aparelhos: null };
globalThis.fetch = async (url) => (String(url).includes("area=empresa") ? new Response("{}", { status: 500, headers: { "content-type": "application/json" } }) : new Response(JSON.stringify(RUIM), { headers: { "content-type": "application/json" } }));
const { reads } = await import("@/services/live/acoes/admin-pessoas"), espera = (ms) => new Promise((r) => { setTimeout(r, ms); });

test("campo vazio não derruba, e o erro aparece", async () => {
  assert.equal(reads.usageNow(30, ""), null); reads.usageNow(30, "empresa"); await espera(200);
  assert.deepEqual(reads.usageNow(30, ""), { total: 0, telas: [{ area: "autonomo", tela: "nova-tela", vezes: 3 }], aparelhos: [], instalado: 0 });
  for (let i = 0; i < 40 && !reads.usageNow(30, "empresa")?.lost; i++) await espera(200);
  assert.deepEqual(reads.usageNow(30, "empresa"), { lost: true });
});
