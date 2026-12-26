/** Achado no teste ligado em 26/12/2026: no cadastro, o front já pedia as missões da loja que ainda não existe, e a API recusava (403). */
import { test } from "node:test";
import assert from "node:assert/strict";
import { ligarAparelho } from "../apoio/aparelho.js";

process.env.NEXT_PUBLIC_API = "sim";
ligarAparelho();
const pedidos = [];
globalThis.fetch = async (u) => { pedidos.push(String(u)); return new Response(JSON.stringify({ itens: [], proximo: null }), { headers: { "content-type": "application/json" } }); };
const { complete } = await import("@/services/live/empresa-retrato");
const loja = () => ({ missions: [], company: { moves: [] }, settings: { gestores: [] } }), em = async (pathname) => { pedidos.length = 0; window.location.pathname = pathname; complete(loja()); for (let i = 0; i < 5; i++) await new Promise((r) => { setImmediate(r); }); return pedidos.length; };

test("no cadastro não pede missões; na área da empresa pede", async () => {
  assert.equal(await em("/cadastro/empresa"), 0); assert.equal(await em("/entrar"), 0);
  assert.ok(await em("/empresa") > 0, "a área continua pedindo o que a base não traz");
});
