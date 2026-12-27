/** 27/12/2026, com a API ligada: marcar a suspeita dizia "A pessoa não tem missão marcada" antes de a lista chegar, e abrir o sino dava erro. */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { ligarAparelho } from "../apoio/aparelho.js";

process.env.NEXT_PUBLIC_API = "sim"; ligarAparelho();
globalThis.document = Object.assign(new EventTarget(), { hidden: false, documentElement: { dataset: {} } });
Object.assign(window.location, { pathname: "/admin/documentos", replace: () => {} });
let falha = false; const espera = () => new Promise((r) => { setTimeout(r, 60); });
globalThis.fetch = async () => (falha ? new Response("{}", { status: 503 }) : new Response(JSON.stringify({ agora: [], futuras: [{ id: "r1", name: "Caixa", place: "Casa Norte", unit: "Centro", date: "2026-12-29", start: 9, hours: 4, status: "reservada" }] }), { status: 200, headers: { "content-type": "application/json" } }));
const { reads } = await import("@/services/live/acoes/admin-dia"), { FIELDS } = await import("@/services/live/acoes");

test("missões marcadas: diz que ainda vêm, depois mostra; falha não vira lista vazia", async () => {
  assert.equal(reads.bookingsOf("p1").vem, true); await espera(); const r = reads.bookingsOf("p1"); assert.equal(r.vem, undefined); assert.equal(r.futuras.length, 1);
  falha = true; reads.bookingsOf("p2"); await espera(); assert.equal(reads.bookingsOf("p2").falhou, true);
  const folha = readFileSync("components/admin/AdminPeople/Suspect.js", "utf8"); assert.equal(/useState\(\(\) => bookingsOf/.test(folha), false); assert.match(folha, /subscribeAdmin/);
});
test("sino do admin: os vistos vão para a API, só os novos", () => {
  const g = FIELDS.find((f) => f.area === "admin" && f.of.includes("lidos")); assert.deepEqual(g.send({ lidos: ["a", "b"] }, { lidos: ["a"] }), ["POST", "/equipe/avisos/lidos", { ids: ["b"] }]); assert.equal(g.send({ lidos: ["a"] }, { lidos: ["a"] }), null);
});
// A tela da Efí dizia "Nada é enviado para a Efí" com a API ligada, quando é enviado. Nenhum aviso de demonstração do admin pode aparecer sem perguntar por LIVE.
test("painel ligado não se diz demonstração", () => {
  const soltas = ["components/admin/AdminSystem/topics/Auto.js", "components/admin/AdminSettings/topics.js"].flatMap((f) => readFileSync(f, "utf8").split("\n").filter((l) => /[Dd]emonstração/.test(l) && !/^\s*(\/\/|\/?\*)/.test(l) && !/LIVE \?/.test(l)).map((l) => `${f}: ${l.trim().slice(0, 90)}`));
  assert.deepEqual(soltas, []);
});
