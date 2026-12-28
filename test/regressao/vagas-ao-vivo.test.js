/** 28/12/2026. Quem só olhava a lista não via a vaga acabar: o recado da API agora traz o número, e a tela troca sem buscar nada. */
import { after, test } from "node:test";
import assert from "node:assert/strict";
import { ligarAparelho } from "../apoio/aparelho.js";

process.env.NEXT_PUBLIC_API = "sim";
ligarAparelho();
Object.assign(globalThis, { window: globalThis, location: { pathname: "/autonomo", search: "", origin: "http://localhost" }, document: { hidden: false, addEventListener() {}, removeEventListener() {} }, addEventListener() {}, removeEventListener() {} });
Object.defineProperty(globalThis, "navigator", { value: { onLine: true }, configurable: true });
const ouve = {}, pedidos = []; globalThis.EventSource = class { constructor() { this.readyState = 1; } addEventListener(k, fn) { ouve[k] = fn; } close() {} };
const gente = (...ids) => ids.map((id) => ({ id, name: "", status: "reservada", hoursOk: false, rating: 0 }));
const BASE = { versao: "v1", partes: { missions: "aaa", settings: "bbb" }, settings: {}, missions: [{ id: "m1", date: "2027-01-10", seats: 2, people: gente("x0") }, { id: "minha", date: "2027-01-10", seats: 2, people: gente("voce") }, { id: "m3", date: "2027-01-10", seats: 1, people: [] }] };
globalThis.fetch = async (u) => { pedidos.push(String(u)); return new Response(JSON.stringify(BASE), { headers: { "content-type": "application/json" } }); };
const { baseNow, forgetAll, onBase, refresh } = await import("@/services/live/base"); after(forgetAll);
const vagas = (missoes) => ouve.vagas({ data: JSON.stringify({ missoes }) }), ver = () => baseNow("autonomo").missions.map((m) => [m.id, m.people.length, m.seats]);

test("a vaga muda na tela sem nenhum pedido, e a próxima leitura traz a lista inteira", async () => {
  let vezes = 0; onBase(() => { vezes++; }, "autonomo"); for (let i = 0; i < 50 && !ouve.vagas; i++) await new Promise((r) => { setImmediate(r); });
  assert.equal(ver().length, 3); const lidas = pedidos.length, desenhou = vezes; vagas({ m1: [2, 2], minha: [2, 2], m3: null, desconhecida: [1, 1] });
  assert.deepEqual(ver(), [["m1", 2, 2], ["minha", 1, 2]], "a da própria pessoa vem pela leitura; a cancelada sai"); assert.equal(pedidos.length, lidas); assert.equal(vezes, desenhou + 1);
  vagas({ desconhecida: [1, 1] }); assert.equal(vezes, desenhou + 1, "missão que a tela não tem não redesenha nada"); ouve.vagas({ data: "estragado" });
  await refresh("autonomo"); assert.match(pedidos.at(-1), /tem=/); assert(!decodeURIComponent(pedidos.at(-1)).includes("missions:"), pedidos.at(-1));
});
