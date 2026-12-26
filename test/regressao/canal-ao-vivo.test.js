/** Achado no teste ligado em 26/12/2026: ao voltar a internet, a tela do autônomo abria também o canal da empresa, e levava 401. */
import { after, test } from "node:test";
import assert from "node:assert/strict";
import { ligarAparelho } from "../apoio/aparelho.js";

process.env.NEXT_PUBLIC_API = "sim";
ligarAparelho();
const ouvidos = {}, canais = [];
Object.assign(globalThis, { window: globalThis, location: { pathname: "/autonomo", search: "", origin: "http://localhost" }, document: { hidden: false, addEventListener() {}, removeEventListener() {} }, addEventListener: (k, fn) => { (ouvidos[k] ??= []).push(fn); }, removeEventListener() {} });
Object.defineProperty(globalThis, "navigator", { value: { onLine: true }, configurable: true });
globalThis.EventSource = class { constructor(u) { canais.push(u); this.readyState = 1; } addEventListener() {} close() {} };
globalThis.fetch = async () => new Response(JSON.stringify({ versao: "1" }), { headers: { "content-type": "application/json" } });
const { forgetAll, onBase } = await import("@/services/live/base"); after(forgetAll);

test("a volta da internet abre só o canal da área da tela", async () => {
  onBase(() => {}, "empresa"); onBase(() => {}, "autonomo"); // os avisos do aparelho ouvem as duas
  for (let i = 0; i < 20 && !canais.length; i++) await new Promise((r) => { setImmediate(r); });
  assert.deepEqual(canais, ["/api/v1/eventos?area=autonomo"]);
  ouvidos.online.forEach((f) => f()); assert.ok(!canais.some((u) => u.includes("empresa")), canais.join(" "));
});
