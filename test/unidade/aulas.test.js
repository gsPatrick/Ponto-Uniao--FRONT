/** As aulas dos cursos: o que a tela aceita da API, o que falta em cada uma e o que o histórico diz. */
import assert from "node:assert/strict";
import { test } from "node:test";

const { clock, isFile, lessonProblem, lessonSrc, paragraphs, tidyLessons } = await import("@/lib/lessons");
const { arrumarApoio } = await import("@/lib/config/apoio");
const { CONTENT } = await import("@/lib/admin/content");
const ID = "0b8f8a52-6f43-4a55-9c5e-5a4b8f0f1c11", words = (v) => (typeof v === "string" ? v.trim() : ""), check = (t, max) => (!t.trim() ? "vazio" : t.length > max ? "longo" : "");

test("resposta estranha não quebra: só passa aula com tipo, id e nome", () => {
  for (const v of [null, undefined, "x", 3, {}, [null, 1, {}, { id: "a", type: "jogo", title: "A" }, { id: "a", type: "video" }]]) assert.deepEqual(tidyLessons(v, words), []);
  assert.deepEqual(tidyLessons([{ id: "a", type: "video", title: " A ", file: "javascript:alert(1)", seconds: "x", extra: 1 }], words), [{ id: "a", type: "video", title: "A" }]);
});
test("curso só com aulas vale, e curso sem nada fica de fora", () => {
  const { cursos } = arrumarApoio({ cursos: [{ id: "novo", name: "Novo", points: [], lessons: [{ id: "a", type: "leitura", title: "A", text: "T" }] }, { id: "vazio", name: "Vazio", points: [] }] }, words);
  assert.equal(cursos.find((c) => c.id === "novo").lessons.length, 1); assert.ok(!cursos.some((c) => c.id === "vazio"));
});
test("cada tipo de aula diz o que falta", () => {
  assert.equal(lessonProblem({ type: "video", title: "A" }, check), "Anexe o vídeo."); assert.equal(lessonProblem({ type: "arquivo", title: "A" }, check), "Anexe o PDF."); assert.equal(lessonProblem({ type: "leitura", title: "A" }, check), "vazio");
  assert.equal(lessonProblem({ type: "video", title: "A", file: ID }, check), ""); assert.equal(lessonProblem({ type: "leitura", title: "A", text: "x".repeat(8001) }, check), "longo");
});
test("o endereço do arquivo muda com quem abre; tempo e parágrafos em palavras", () => {
  assert.equal(lessonSrc(ID, "admin"), `/api/v1/equipe/cursos/arquivos/${ID}`); assert.equal(lessonSrc(ID, "autonomo"), `/api/v1/cursos/arquivos/${ID}`); assert.equal(isFile("https://x.com/a.mp4"), false);
  assert.deepEqual([clock(45), clock(90), clock(3700)], ["45 s", "1 min 30 s", "1 h 1 min"]); assert.deepEqual(paragraphs("a\n\n\nb\nc"), ["a", "b\nc"]);
});
test("o histórico diz quando uma aula entrou ou o texto mudou", () => {
  const base = [{ id: "c", name: "C", minutes: 3, points: ["x"] }], com = (text) => [{ ...base[0], lessons: [{ id: "a", type: "leitura", title: "A", text }] }];
  assert.match(CONTENT.cursos.say(base, com("abc"))[0].to, /A \(Leitura\), 3 letras/); assert.equal(CONTENT.cursos.say(com("abc"), com("abcd")).length, 1); assert.equal(CONTENT.cursos.say(base, base).length, 0);
});
