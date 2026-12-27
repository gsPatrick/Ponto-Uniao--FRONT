/** Achado em 26/12/2026 nas respostas inesperadas da empresa: papel, nome, unidade antiga ou recarga sem valor derrubavam a área inteira. */
import { readFileSync } from "node:fs";
import { test } from "node:test";
import assert from "node:assert/strict";
import { ligarAparelho } from "../apoio/aparelho.js";

ligarAparelho();
const { shape } = await import("@/services/live/vazio"), { ACCESS, can } = await import("@/lib/company");
const com = (estrago) => { const b = JSON.parse(readFileSync(new URL("../respostas/empresa-cheia.json", import.meta.url), "utf8")); estrago(b); return shape("empresa", b); };

test("papel vazio ou que a tela não conhece vira Gestor, sem nenhum poder", () => {
  for (const papel of [null, undefined, "", "auditor"]) {
    const s = com((b) => { b.settings.gestores.forEach((g) => { g.papel = papel; }); }).settings;
    assert.equal(ACCESS[s.gestores[0].papel][0], "Gestor");
    for (const o of ["publicar", "dinheiro", "conta", "pessoas"]) assert.equal(can(s, o), false, `${papel}: ${o}`);
  }
  assert.ok(!Object.keys(ACCESS).includes("outro"), "não aparece nas listas de papéis");
});
test("item nulo sai da lista e campo nulo vira texto vazio", () => {
  const s = com((b) => { b.settings.unidadesAntigas = [null]; b.settings.gestores[0].email = null; b.company.recargas = null; });
  assert.deepEqual([s.settings.unidadesAntigas, s.settings.gestores[0].email, s.company.recargas], [[], "", []]);
});
test("contestação de fatura com o item incompleto ainda aparece", () => {
  const [c] = com((b) => { Object.assign(b.settings.contestadas[0].item, { date: null, role: null, pay: null }); }).settings.contestadas;
  assert.match(c.item.date, /^\d{4}-\d\d-\d\d$/); assert.deepEqual([c.item.role, c.item.pay], ["outra", 0]);
});
test("sem o nome nos ajustes, vale o da empresa; sem nenhum, a tela ainda tem título", () => {
  assert.equal(com((b) => { b.settings.nome = null; b.company.name = "Loja Boa"; }).settings.nome, "Loja Boa");
  assert.equal(com((b) => { b.settings.nome = null; b.company.name = null; }).settings.nome, "Sua empresa");
});
test("o que a API não manda a um papel continua faltando, e o certo não muda", () => {
  assert.ok(!("limite" in com((b) => { delete b.settings.limite; }).settings));
  const b = JSON.parse(readFileSync(new URL("../respostas/empresa-cheia.json", import.meta.url), "utf8")), s = shape("empresa", b);
  assert.deepEqual([s.settings.gestores, s.settings.unidades, s.company.moves, s.company.invoices], [b.settings.gestores, b.settings.unidades, b.company.moves, b.company.invoices]);
});
