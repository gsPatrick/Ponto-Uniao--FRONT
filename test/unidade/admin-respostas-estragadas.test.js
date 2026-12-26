/** Pessoas, Empresas, Cursos, Comunidade, Dicas, Registro e donos com cada campo da API vazio, nulo, ausente ou de outro tipo: a leitura entrega algo que a tela aceita, sem derrubar. */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { after, test } from "node:test";

process.env.NEXT_PUBLIC_API = "sim";
const { pessoa, empresa, respostas } = JSON.parse(readFileSync("test/apoio/respostas/admin-pessoas.json", "utf8")); respostas["GET /conta/preferencias"] ??= {};
let agora = {}; const guardado = { "ponto.sessao.admin": "1" };
globalThis.localStorage = globalThis.sessionStorage = { getItem: (k) => guardado[k] ?? null, setItem: (k, v) => { guardado[k] = v; }, removeItem: (k) => { delete guardado[k]; } };
Object.assign(globalThis, { window: globalThis, location: { pathname: "/admin/pessoas", origin: "http://localhost" }, addEventListener() {}, removeEventListener() {}, matchMedia: () => ({ matches: false, addEventListener() {} }), document: { addEventListener() {}, removeEventListener() {}, visibilityState: "visible", documentElement: { dataset: {} } } });
const chaveDe = (u) => { const [p, q = ""] = u.replace("/api/v1", "").split("?"); return `GET ${p}${p === "/equipe/contas" ? ` ${new URLSearchParams(q).get("area")}` : ""}`; };
globalThis.fetch = async (u) => { const k = chaveDe(String(u)), c = k in agora ? agora[k] : respostas[k]; return new Response(JSON.stringify(c === undefined ? { error: "nao-existe", message: "Não existe." } : c), { status: c === undefined ? 404 : 200, headers: { "content-type": "application/json" } }); };
const { forgetPeeks } = await import("@/services/live/espiar"), contas = await import("@/services/admin/contas"), { cursosNow } = await import("@/services/admin/cursos"), { postsNow, tipsNow } = await import("@/services/admin/comunidade"), { registroNow } = await import("@/services/admin/registro"), { reads } = await import("@/services/live/acoes/admin-pessoas");
const { byName, done, since, stateOf, statesOf } = await import("@/lib/admin/accounts"), turmas = await import("@/lib/admin/classes"), mural = await import("@/lib/admin/community"), { logText } = await import("@/lib/admin/log"), { logList, peopleOf, sentence } = await import("@/lib/admin/registry");
globalThis.EventSource = class { addEventListener() {} close() {} };
const sair = (await import("@/services/live/base")).onBase(() => {}, "admin"); after(sair); // quem é dono vem com a base
const TUDO = { pessoasNow: contas.pessoasNow, empresasNow: contas.empresasNow, cursosNow, postsNow, tipsNow, registroNow, ownersNow: reads.ownersNow, excluidasNow: reads.excluidasNow, pessoa: () => contas.fichaOf(pessoa), empresa: () => contas.fichaOf(empresa), falta: () => contas.pendingOf(empresa) };
const espera = () => new Promise((r) => { setTimeout(r, 2); });
async function ler() { forgetPeeks(); const r = {}; for (let i = 0; i < 5; i++) { for (const [k, f] of Object.entries(TUDO)) r[k] = f(); await espera(); } return r; }
/** O que as listas fazem com cada item. */
const EU = { id: "a1", nome: "" };
function usar(r) {
  const ditos = [];
  for (const l of ["pessoasNow", "empresasNow"]) { [...r[l]].sort(byName); for (const c of r[l]) ditos.push(stateOf(c), statesOf(c), done(c.missoesFeitas), c.criadoEm && since(c.criadoEm), c.nome); }
  for (const t of r.cursosNow) ditos.push(turmas.unmarked(t), turmas.stages(t), turmas.tabOf(t), turmas.classWhen(t), turmas.freesText(t), turmas.leftOf(t));
  for (const tab of ["fazer", "fora"]) mural.postList(r.postsNow, { tab, kind: "todos", query: "a" }); for (const p of r.postsNow) ditos.push(mural.whatOf(p), mural.whyHere(p));
  ditos.push(peopleOf(r.registroNow, EU)); logList(r.registroNow, { kind: "todos", who: "todos", period: "sempre", day: "", query: "a" }, EU); for (const x of r.registroNow) ditos.push(sentence(x, EU), logText(x));
  assert.doesNotMatch(JSON.stringify(ditos), /undefined|NaN|Invalid Date|\[object/);
  for (const l of ["pessoasNow", "empresasNow", "cursosNow", "postsNow", "tipsNow", "registroNow", "ownersNow", "excluidasNow", "falta"]) assert.ok(Array.isArray(r[l]), l);
}
test("resposta normal: tudo chega", async () => { agora = {}; await new Promise((r) => { setTimeout(r, 100); }); const r = await ler(); usar(r); for (const k of ["pessoasNow", "empresasNow", "cursosNow", "postsNow", "tipsNow", "registroNow", "ownersNow", "excluidasNow", "falta"]) assert.ok(r[k].length, k); assert.ok(r.pessoa && r.empresa); });
test("corpo inteiro errado", async () => { for (const c of [null, {}, [], "texto", { itens: null }, { itens: [null, {}, { id: "x" }] }]) { agora = Object.fromEntries(Object.keys(respostas).map((k) => [k, c])); try { usar(await ler()); } catch (e) { throw new Error(`${JSON.stringify(c)}: ${e.stack.split("\n").slice(0, 3).join(" ")}`); } } });
const caminhos = (v, antes = []) => (!v || typeof v !== "object" ? [] : (Array.isArray(v) ? (v.length ? [[0, v[0]]] : []) : Object.entries(v)).flatMap(([k, x]) => [[...antes, k], ...caminhos(x, [...antes, k])]));
for (const k of Object.keys(respostas).filter((x) => !/conteudos|regras/.test(x))) test(`${k}: cada campo ausente, nulo ou desconhecido`, async () => {
  const ruins = [];
  for (const c of caminhos(respostas[k])) for (const [nome, v] of [["ausente"], ["nulo", null], ["outro", "novidade"]]) {
    const corpo = structuredClone(respostas[k]), dono = c.slice(0, -1).reduce((o, x) => o[x], corpo); if (nome === "ausente") { if (Array.isArray(dono)) dono.splice(c.at(-1), 1); else delete dono[c.at(-1)]; } else dono[c.at(-1)] = v;
    agora = { [k]: corpo }; try { usar(await ler()); } catch (e) { ruins.push(`${c.join(".")} ${nome}: ${e.message.slice(0, 90)} ${e.stack.split("\n")[1].replace(/.*FRONT\//, "").slice(0, 60)}`); }
  }
  assert.deepEqual(ruins, []);
});
