/** 25/12/2026: a passkey mandava tipo "admin", que a API recusa. No login de todos vai sem tipo; na equipe, "equipe". */
import assert from "node:assert/strict";
import { test } from "node:test";
import { ligarAparelho } from "../apoio/aparelho.js";

process.env.NEXT_PUBLIC_API = "sim";
ligarAparelho();
const buf = new Uint8Array([1, 2, 3]).buffer, pedidos = [];
Object.defineProperty(globalThis, "navigator", { configurable: true, value: { userAgent: "teste", onLine: true, credentials: { get: async () => ({ id: "chave-1", rawId: buf, type: "public-key", response: { authenticatorData: buf, clientDataJSON: buf, signature: buf }, getClientExtensionResults: () => ({}) }) } } });
globalThis.PublicKeyCredential = globalThis.window.PublicKeyCredential = function PublicKeyCredential() {};
let tipo;
globalThis.fetch = async (url, { body } = {}) => {
  const opcoes = String(url).endsWith("/opcoes"); if (!opcoes) pedidos.push(JSON.parse(body));
  return new Response(JSON.stringify(opcoes ? { desafio: "d", opcoes: { challenge: "AQID", rpId: "localhost" } } : { tipo }), { status: 200, headers: { "Content-Type": "application/json" } });
};
const { enterWithKey, isKnown } = await import("@/services/passkeys");
test("sem área, vai sem tipo; admin vai como equipe e volta como admin; as outras vão como são", async () => {
  tipo = "autonomo"; assert.equal((await enterWithKey()).tipo, "autonomo"); assert(!("tipo" in pedidos.at(-1)));
  tipo = "equipe"; assert.equal((await enterWithKey({ area: "admin" })).tipo, "admin"); assert.equal(pedidos.at(-1).tipo, "equipe"); assert(isKnown("admin"));
  tipo = "empresa"; await enterWithKey({ area: "empresa" }); assert.equal(pedidos.at(-1).tipo, "empresa");
});
