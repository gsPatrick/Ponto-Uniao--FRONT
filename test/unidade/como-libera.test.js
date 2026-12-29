/** Cada curso diz como a pessoa faz (aplicativo, presencial ou os dois), quem dá e se a carteira vale. E a contagem até a missão começar. */
import assert from "node:assert/strict";
import { test } from "node:test";

const T = await import("@/lib/training"), { arrumarApoio } = await import("@/lib/config/apoio"), { CONTENT } = await import("@/lib/admin/content"), { startsIn } = await import("@/lib/missions");
const words = (v) => (typeof v === "string" ? v.trim() : ""), curso = (x) => ({ id: "c", name: "C", minutes: 3, points: ["x"], ...x });

test("sem escolha, ou com valor estranho, vale o padrão, e o curso guardado não muda", () => {
  for (const x of [{}, { way: "outro", by: 3, card: "não" }, { way: null }]) assert.deepEqual([T.wayOf(x), T.giverOf(x), T.takesCard(x), T.tidyWay(x)], ["app", "ponto", true, {}]);
  assert.equal(T.wayOf(undefined), "app");
});
test("curso presencial vale sem aula e sem cuidado; os outros não", () => {
  const { cursos } = arrumarApoio({ cursos: [{ id: "a", name: "A", points: [], way: "presencial", by: "empresa", card: false }, { id: "b", name: "B", points: [], way: "ambos" }] }, words);
  assert.deepEqual(cursos.find((c) => c.id === "a"), { id: "a", name: "A", minutes: 3, points: [], way: "presencial", by: "empresa", card: false }); assert.ok(!cursos.some((c) => c.id === "b"));
  assert.equal(CONTENT.cursos.wrong([curso({ points: [], way: "presencial" })], {}), ""); assert.match(CONTENT.cursos.wrong([curso({ points: [], way: "ambos" })], {}), /pelo menos uma aula/);
});
test("o histórico diz a troca em palavras", () => {
  const say = CONTENT.cursos.say([curso()], [curso({ way: "ambos", by: "empresa", card: false })]).map((l) => `${l.from} > ${l.to}`);
  assert.deepEqual(say, ["No aplicativo > Os dois", "Ponto União > Empresa", "Sim > Não"]);
});
test("começa em: só no último dia, e some quando começa", () => {
  const em = (min) => { const d = new Date(Math.ceil(Date.now() / 6e4) * 6e4 + min * 6e4), p = (n) => String(n).padStart(2, "0"); return { date: `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`, start: d.getHours() + d.getMinutes() / 60, hours: 4 }; };
  assert.match(startsIn(em(780)), /^(13\sh|13\sh 1\smin|12\sh 59\smin)$/); assert.equal(startsIn(em(1500)), ""); assert.equal(startsIn(em(-5)), "");
});
