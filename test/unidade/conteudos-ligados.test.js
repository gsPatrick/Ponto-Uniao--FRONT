/** Os conteúdos de Sistema entre a API e a tela: ida e volta sem perder nada, com os valores iniciais da própria API. */
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { test } from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";
import { CONTENT, contentProblem } from "@/lib/admin/content";
import arrumar from "@/lib/config/arrumar";
import INICIAL from "@/lib/config/inicial";
import { placeOf, readOne, writeAll } from "@/services/live/conteudos";

const API = fileURLToPath(new URL("../../../Ponto-Uniao--API/src/config/conteudo/index.js", import.meta.url)), ok = existsSync(API);
const E = ok ? JSON.parse(JSON.stringify((await import(pathToFileURL(API))).EDITAVEL)) : null, IDS = Object.keys(CONTENT), now = (k) => E[k], first = arrumar(INICIAL);
test("cada ajuste da tela tem um lugar na API, e nada mudado volta igual", { skip: !ok }, () => {
  for (const id of IDS) {
    const [key] = placeOf(id); assert.ok(key in E, `${id}: a API não tem ${key}`);
    if (key === "legal") continue; // sempre sobe de versão
    const { desligados, desligadas, ...back } = Array.isArray(E[key]) ? { l: writeAll({ [id]: readOne(id, E[key]) }, now)[key] } : writeAll({ [id]: readOne(id, E[key]) }, now)[key];
    assert.deepEqual(back, Array.isArray(E[key]) ? { l: E[key] } : E[key], id);
  }
});
test("o que a tela mostra é o mesmo texto da demonstração, com os códigos da API", { skip: !ok }, () => {
  const say = (v) => JSON.stringify(Array.isArray(v) ? v.map(({ id, code, ...x }) => x) : v, (k, x) => (x && typeof x === "object" && !Array.isArray(x) ? Object.fromEntries(Object.entries(x).sort()) : x));
  for (const id of IDS) {
    const got = structuredClone(readOne(id, E[placeOf(id)[0]]));
    if (id === "comunidade") delete got.limites.denunciasParaEsconder; // só a API tem: a tela não mostra, e ao salvar ele volta como veio
    assert.equal(say(got), say(CONTENT[id].first(first)), id);
  }
});
test("o que a tela lê da API passa nas conferências da tela", { skip: !ok }, () => { for (const id of IDS) assert.equal(contentProblem(id, readOne(id, E[placeOf(id)[0]]), { fees: [] }), "", id); });
test("dois ajustes da mesma chave vão juntos; item desligado, novo e texto legal", { skip: !ok }, () => {
  const g = readOne("lista.opcoes.gastos", E.opcoes), o = readOne("lista.opcoes.oferece", E.opcoes);
  const { opcoes } = writeAll({ "lista.opcoes.gastos": [...g, { id: "pedagio", name: " Pedágio ", on: true }], "lista.opcoes.oferece": o.map((i) => ({ ...i, on: i.id !== "lanche" })) }, now);
  assert.deepEqual(opcoes.gastos.at(-1), { id: "pedagio", nome: "Pedágio", ligado: true }); assert.equal(opcoes.oferece.find((i) => i.id === "lanche").ligado, false); assert.deepEqual(opcoes.segmentos, E.opcoes.segmentos);
  const s = "lista.suporte.assuntos.empresa.suporte", { assuntos } = writeAll({ [s]: readOne(s, E.assuntos).map((i) => ({ ...i, on: i.name !== "Cadastro" })) }, now);
  assert.ok(!assuntos.empresa.suporte.includes("Cadastro")); assert.deepEqual(assuntos.desligados.empresa.suporte, ["Cadastro"]); assert.equal(readOne(s, assuntos).find((i) => i.name === "Cadastro").on, false); assert.ok(assuntos.autonomo.suporte.includes("Cadastro"));
  const q = readOne("duvidas.trabalhar", E.duvidas), { duvidas } = writeAll({ "duvidas.trabalhar": q.map((x, i) => ({ ...x, on: i > 0 })) }, now); assert.equal(duvidas.trabalhar.length, q.length - 1); assert.equal(duvidas.desligadas.trabalhar[0].q, q[0].name);
  const t = readOne("legal.termos", E.legal), { legal } = writeAll({ "legal.termos": { ...t, lead: "Outra abertura." } }, now);
  assert.equal(legal.textos.termos.lead, "Outra abertura."); assert.deepEqual(legal.textos.privacidade, E.legal.textos.privacidade); assert.notEqual(legal.versao, E.legal.versao); assert.equal(legal.minuta, true); assert.match(JSON.stringify(legal.mudancas.empresa), /Abertura/);
});
test("resposta estragada vale como no começo, sem derrubar a tela", () => { for (const id of IDS) for (const v of [null, undefined, {}, [], "x", { itens: null }]) assert.ok(readOne(id, v), id); });
