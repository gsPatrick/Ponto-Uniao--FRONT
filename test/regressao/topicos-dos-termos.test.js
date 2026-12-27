/** 27/12/2026: em Sistema só dava para trocar frases dos textos legais. Agora entram, saem e mudam de lugar tópicos e frases, e o aviso de minuta sai pelo painel. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { ligarAparelho } from "../apoio/aparelho.js";

ligarAparelho();

const { CONTENT, LEGAL, bodyOf, contentProblem, legalChanges, legalPatch, legalWhere, linesOf, newId } = await import("@/lib/admin/content");
const { contentHistory, contentNow, publishContent } = await import("@/services/admin/conteudos"), { configNow, resetConfig } = await import("@/services/config");
const { writeAll, readOne } = await import("@/services/live/conteudos"), { doc: inteiro } = await import("@/lib/config/arrumar");
const doc = LEGAL[0][2], fees = { fees: [10] };

test("as frases voltam iguais ao texto original, com as listas no lugar", () => { for (const [, , d] of LEGAL) for (const s of d.sections) assert.deepEqual(bodyOf(linesOf(s.body)), s.body); });
test("tópico novo, tirado, renomeado e fora de ordem são ditos pelo nome", () => {
  const [a, b, ...rest] = doc.sections, novo = { id: newId(doc.sections, "Uso da câmera"), title: "Uso da câmera", body: ["Só para o QR Code."] };
  assert.equal(legalChanges(doc, doc).length, 0);
  const next = { ...doc, sections: [{ ...b, title: "Outro nome" }, ...rest, novo] }, where = legalWhere(doc, next);
  assert.deepEqual(where, [a.title, "Outro nome", "Uso da câmera"]);
  assert.deepEqual(legalWhere(doc, { ...doc, sections: [b, a, ...rest] }), ["Ordem dos tópicos"]);
  assert.equal(contentProblem("legal.termos", next, fees), ""); assert.ok(inteiro(next));
});
test("frase tirada no meio não faz as de baixo parecerem trocadas", () => {
  const i = doc.sections.findIndex((s) => linesOf(s.body).length > 2), s = doc.sections[i], next = { ...doc, sections: doc.sections.map((x, k) => (k === i ? { ...x, body: bodyOf(linesOf(x.body).slice(1)) } : x)) };
  const c = legalChanges(doc, next); assert.equal(c.length, 1); assert.equal(c[0].to, "Tirado"); assert.equal(c[0].where, s.title);
});
test("nome vazio, texto vazio, taxa à mão e tópico demais não passam", () => {
  const com = (s) => contentProblem("legal.termos", { ...doc, sections: [...doc.sections, { id: "x", title: "Teste", body: ["Oi."], ...s }] }, fees);
  assert.equal(com({}), ""); assert.match(com({ title: " " }), /nome do tópico/); assert.match(com({ body: [""] }), /Escreva/); assert.match(com({ body: ["A empresa paga 10% de taxa"] }), /antes de publicar/); assert.match(com({ body: [] }), /pelo menos uma/); assert.match(com({ body: Array(41).fill("Oi.") }), /demais/);
});
test("com muitos tópicos trocados, o resumo cabe no limite da API", () => {
  const { mudancas } = legalPatch({ termos: { doc, where: Array.from({ length: 40 }, (_, i) => `Tópico de nome comprido número ${i}`) } }, {}, new Date().toISOString());
  assert.ok(mudancas.empresa[0][1].length <= 300); assert.match(mudancas.empresa[0][1], /e mais \d+/);
});
test("publicar um tópico novo muda o texto, sobe a versão e fica no histórico; a minuta sai pelo painel", async () => {
  const legal = await import("@/lib/legal/meta"), termos = (await import("@/lib/legal/termos")).default, versao = legal.LEGAL_VERSION, now = contentNow("legal.termos");
  await publishContent({ values: { "legal.termos": { ...now, sections: [...now.sections, { id: "camera", title: "Uso da câmera", body: ["Só para o QR Code."] }] } }, reason: "Orientação do advogado" });
  assert.equal(termos.sections.at(-1).title, "Uso da câmera"); assert.notEqual(legal.LEGAL_VERSION, versao); assert.match(JSON.stringify(legal.legalSince("autonomo", versao)), /Uso da câmera/);
  const meio = legal.LEGAL_VERSION; await publishContent({ values: { "legal.situacao": { minuta: false } }, reason: "Orientação do advogado" });
  assert.equal(configNow().legal.minuta, false); assert.notEqual(legal.LEGAL_VERSION, meio); assert.equal(contentHistory()[0].mudou[0].itens[0].to, "Versão final"); resetConfig(); assert.equal(configNow().legal.minuta, true);
});
test("com a API ligada, a situação vai junto do texto na mesma versão", () => {
  const legal = { versao: "0.2", data: "x", minuta: true, mudancas: { autonomo: [["a", "b"]], empresa: [["a", "b"]] }, textos: { termos: doc, privacidade: LEGAL[1][2], "conta-propria": LEGAL[2][2] } };
  const out = writeAll({ "legal.situacao": { minuta: false }, "legal.termos": { ...doc, lead: "Outra." } }, () => legal).legal;
  assert.deepEqual([out.minuta, out.versao, out.textos.termos.lead], [false, "0.3", "Outra."]); assert.ok(!("situacao" in out.textos)); assert.deepEqual(readOne("legal.situacao", out), { minuta: false }); assert.ok(CONTENT["legal.situacao"].accept);
});
