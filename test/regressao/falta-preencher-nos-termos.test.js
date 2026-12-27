/** 28/12/2026: para preencher uma parte dos termos era preciso caçar o tópico e apagar a etiqueta, e o nome da página não mudava. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { ligarAparelho } from "../apoio/aparelho.js";

ligarAparelho();
const { CONTENT, LEGAL, fillGap, gapsOf, legalChanges, phraseAt, phrases, setPhrase } = await import("@/lib/admin/content");

test("preencher põe o valor no lugar da marca, sem ponto dobrado", () => {
  assert.equal(fillGap("Confirma em até [[prazo]]. Se houver", 0, "2 dias."), "Confirma em até 2 dias. Se houver");
  assert.equal(fillGap("Foro: [[definir]], sem prejuízo", 0, "Novo Hamburgo"), "Foro: Novo Hamburgo, sem prejuízo");
  assert.equal(fillGap("A: [[um]]. B: [[dois]].", 1, "x"), "A: [[um]]. B: x.");
});
test("“já está certa” só aparece quando a frase fica inteira sem a marca", () => {
  assert.equal(fillGap("Ela só vale se a pessoa aceitar: [[confirmar o limite]].", 0), "Ela só vale se a pessoa aceitar."); assert.equal(fillGap("{tolerancia} [[confirmar a tolerância]]", 0), "{tolerancia}");
  const certa = (t) => gapsOf(t).map((g) => g.sure);
  assert.deepEqual([certa("Vale: [[confirmar]]."), certa("{seguidas} [[revisar com advogado]]"), certa("Continua valendo. Limites do bloqueio: [[revisar com advogado]]."), certa("em até [[prazo]]."), certa("Foro: [[definir com advogado]], sem")], [[true], [true], [false], [false], [false]]);
});
test("todas as partes dos três textos dá para preencher, e nenhuma sobra", () => {
  for (const [id, , inicial] of LEGAL) {
    let doc = inicial;
    for (const [path] of phrases(inicial)) while (gapsOf(phraseAt(doc, path)).length) { const t = phraseAt(doc, path); doc = setPhrase(doc, path, fillGap(t, 0, gapsOf(t)[0].sure ? "" : "resposta")); }
    for (const [path, , t] of phrases(doc)) assert.doesNotMatch(t, /\[\[|: ?\.|\.\.|\s\./, `${id} ${path}`); assert.equal(CONTENT[`legal.${id}`].wrong(doc, { fees: [] }), "");
  }
});
test("o nome da página muda, com limite, e entra na conferência", () => {
  const [id, , doc] = LEGAL[0], novo = { ...doc, title: "Regras de uso" };
  assert.deepEqual(legalChanges(doc, novo).map((c) => [c.where, c.to]), [["Nome da página", "Regras de uso"]]);
  assert.match(CONTENT[`legal.${id}`].wrong({ ...doc, title: "" }, { fees: [] }), /nome da página/);
});
test("a conferência fala em palavras, sem os sinais de marca", () => {
  const [id, , doc] = LEGAL[0], [path, , t] = phrases(doc).find(([, , x]) => gapsOf(x).length), said = CONTENT[`legal.${id}`].say(doc, setPhrase(doc, path, fillGap(t, 0, "pronto")));
  assert.equal(said.length, 1); assert.doesNotMatch(JSON.stringify(said), /\[\[|\]\]/); assert.match(said[0].from, /falta: /);
});
