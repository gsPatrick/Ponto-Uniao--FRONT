/** A redação do site é fixa; o que cita regra muda com a regra. */
import assert from "node:assert/strict";
import { test } from "node:test";
import arrumar from "@/lib/config/arrumar";
import { ROLES } from "@/lib/missions";
import * as regras from "@/lib/rules";
import { companyText, examples, needsText, period, rolesNote, shown } from "@/lib/siteRules";

const com = (mudar = {}) => ({ ...regras, ROLES, ...mudar });
const funcoes = (mudar) => ROLES.map((x) => ({ ...x, ...(mudar[x.id] ?? mudar.todas) }));
test("com as regras de hoje, a redação aprovada, letra por letra", () => {
  const r = com();
  assert.equal(companyText(r), "Você define a função, o horário e quantas pessoas precisa. Paga antes, com saldo, e vê o total antes de publicar.");
  assert.equal(needsText(r), "Peça treinamento ou nota mínima quando a função exigir."); assert.equal(rolesNote(r), "Algumas pedem um treinamento antes da primeira missão.");
  assert.deepEqual(examples(r).map((m) => [m.day, m.role, m.when, m.pay]), [[1, "Reposição de gôndola", "Terça, 14h às 18h", 72], [3, "Operador de caixa", "Quinta, 8h às 12h", 80], [5, "Apoio no estoque", "Sábado, 9h às 15h", 108]]);
});
test("fatura ligada, a frase da empresa fala das duas formas", () => assert.match(companyText(com({ BILLING: true })), /Paga por fatura, ou antes, com saldo,/));
test("treinamento e nota mínima só aparecem se a empresa pode pedir", () => {
  const semCurso = com({ COURSES: false, ROLES: funcoes({ todas: { training: false } }) });
  assert.equal(needsText(semCurso), "Peça nota mínima quando a função exigir."); assert.equal(rolesNote(semCurso), "");
  assert.equal(needsText(com({ MIN_RATING: [0] })), "Peça treinamento quando a função exigir."); assert.equal(needsText({ ...semCurso, MIN_RATING: [0] }), "");
  assert.equal(rolesNote(com({ COURSES: false })), rolesNote(com())); // a função continua pedindo o curso
});
test("nome, valor e duração do exemplo seguem a função e o limite da missão", () => {
  const [a, b, c] = examples(com({ HOURS_MAX: 5, ROLES: funcoes({ reposicao: { name: "Gôndola", rate: 25 } }) }));
  assert.deepEqual([a.role, a.pay], ["Gôndola", 100]); assert.equal(b.pay, 80); assert.deepEqual([c.when, c.pay], ["Sábado, 9h às 14h", 90]);
  assert.equal(examples(com({ HOURS_MIN: 6 }))[0].when, "Terça, 14h às 20h"); assert.equal(period(8, 4.5), "8h às 12h30"); assert.equal(period(20, 6), "20h às 2h");
});
test("função desligada sai do exemplo e outra entra no mesmo dia; sem outra, o dia sai", () => {
  const sem = examples(com({ ROLES: funcoes({ caixa: { inactive: true } }) })); assert.deepEqual(sem.map((m) => m.day), [1, 3, 5]); assert.ok(sem.every((m) => m.id !== "caixa")); assert.equal(new Set(sem.map((m) => m.id)).size, 3);
  const uma = com({ ROLES: funcoes({ estoque: {}, todas: { inactive: true } }) }); assert.deepEqual(examples(uma).map((m) => m.id), ["estoque"]); assert.equal(shown(uma, ["caixa", "estoque"]).length, 1);
});
test("texto de página que venha da API é ignorado", () => { const v = arrumar({ site: { abertura: { texto: "Outro" } }, sitemeta: { inicio: { titulo: "Outro" } } }); assert.ok(!("site" in v) && !("sitemeta" in v)); });
test("texto legal só sai do Google enquanto é minuta", () => { assert.equal(arrumar({}).legal.minuta, true); assert.equal(arrumar({ legal: { minuta: false } }).legal.minuta, false); });
