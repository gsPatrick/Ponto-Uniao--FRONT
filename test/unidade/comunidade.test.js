/** Os pontos da Comunidade na demonstração: o que já estava guardado, a soma, as novidades e o resumo do Início. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { pointsText } from "@/lib/community";
import { myPoints, newPoints, pointsNotice, samplesOf, talkOf } from "@/lib/communityPoints";
import { communitySummary, HIDDEN, personOf, wall } from "@/services/community";
import INICIAL from "@/lib/config/inicial";

const L = INICIAL.comunidade.limites, POSTS = samplesOf({ caso: "" }, L)[0], NOW = Date.now(), iso = (min) => new Date(NOW - min * 6e4).toISOString();
const meu = (id, recebidos, extra) => ({ id, pai: "", assunto: "conversa", texto: "Oi", em: iso(60), situacao: "publicada", recebidos, ...extra });
const s = (pessoas, extra) => ({ foto: "", mural: { pessoas: { dentro: true, perfil: { nome: "Marina", lugar: "", apresentacao: "", mostra: HIDDEN }, itens: [], ...pessoas } }, ...extra });
test("reações guardadas viram pontos, sem as dadas em si mesma, e o perfil antigo mostra a soma", () => {
  const p = talkOf(s({ itens: [meu("e1")], reacoes: { x1: "ajudou", x2: "gostei", e1: "gostei" }, perfil: { nome: "Marina", lugar: "", apresentacao: "", mostra: { foto: true } } }));
  assert.deepEqual(p.pontos, { x1: true, x2: true }); assert.equal(p.perfil.mostra.pontos, true); assert.equal(p.perfil.mostra.foto, true); assert.ok(!("reacoes" in p));
  assert.equal(talkOf({}).perfil, null); const x1 = wall(s({ reacoes: { x1: "ajudou" } })).find((x) => x.id === "x1"); assert.deepEqual([x1.pontos, x1.meuPonto], [18, true]);
});
test("só o que está no ar conta: retirado, em análise, fora da Comunidade ou em conversa que sumiu fica de fora", () => {
  const itens = [meu("e1", [iso(9), iso(8)]), meu("e2", [iso(7)], { situacao: "retirada" }), meu("e3", [iso(6)], { pai: "x1" }), meu("e4", [iso(5)], { pai: "sumiu" })];
  assert.equal(myPoints(talkOf(s({ itens })), POSTS), 3); assert.equal(myPoints(talkOf(s({ itens, dentro: false })), POSTS), 0); assert.equal(myPoints(talkOf(s({ itens, parada: "Motivo" })), POSTS), 0);
});
test("novidades contam desde a última visita, em uma linha, e dizem onde", () => {
  const itens = [meu("e1", [iso(9), iso(3)]), meu("e3", [iso(2)], { pai: "x1" })], de = (p) => newPoints(talkOf(s(p)), POSTS);
  assert.deepEqual(de({ itens }), { n: 3, onde: "O que você escreveu" }); assert.deepEqual(de({ itens, visto: iso(5) }).n, 2); assert.deepEqual(de({ itens, visto: iso(0) }).n, 0);
  assert.deepEqual(de({ itens: [itens[1]] }).onde, "Seu comentário"); assert.equal(pointsNotice(s({ itens: [itens[0]] }), L)[0].title, "Sua publicação recebeu 2 pontos"); assert.deepEqual(pointsNotice(s({ itens, visto: iso(0) }), L), []);
  assert.deepEqual([0, 1, 11, 1638].map(pointsText), ["0 pontos", "1 ponto", "11 pontos", "1.638 pontos"]);
});
test("a soma acompanha o meu ponto, e quem prefere não mostra", () => {
  assert.equal(personOf("p4", s({})).pontos, 21); assert.equal(personOf("p4", s({ pontos: { x1: true } })).pontos, 22); assert.equal(personOf("p2", s({})).pontos, null);
  const itens = [meu("e1", [iso(1)])], perfil = (pontos) => ({ nome: "Marina", lugar: "", apresentacao: "", mostra: { ...HIDDEN, pontos } });
  assert.equal(personOf("eu", s({ itens }), {}).pontos, 1); assert.equal(personOf("eu", s({ itens, perfil: perfil(false) }), {}).pontos, null);
});
test("resumo do Início: duas recentes de outras pessoas, sem bloqueados; de fora, sem números meus", () => {
  const itens = [meu("e1", [iso(1)])], r = communitySummary(s({ itens, bloqueados: ["p4"] }));
  assert.deepEqual([r.ligada, r.pode, r.dentro, r.pontos, r.pontosNovos, r.respostasNovas], [true, "publicar", true, 1, 1, 0]); assert.deepEqual(r.recentes.map((x) => x.id), ["x2", "x3"]);
  assert.deepEqual(Object.keys(r.recentes[0]), ["id", "autor", "texto", "em", "pontos", "comentarios"]);
  const fora = communitySummary({ foto: "" }); assert.deepEqual([fora.dentro, fora.pontos, fora.recentes.length], [false, 0, 2]); assert.deepEqual(communitySummary(s({ caso: "vazia" })).recentes, []);
});
