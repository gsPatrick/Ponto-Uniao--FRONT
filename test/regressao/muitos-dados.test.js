/** "Muitos dados", de Simular: enche as duas áreas e, ao desligar, devolve os ajustes de antes. Em 25/12/2026 não havia como ver a conta cheia. */
import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { ligarAparelho } from "../apoio/aparelho.js";
import { parar } from "../apoio/relogio.js";

parar();
const aparelho = ligarAparelho();
const { getSnapshot, resetDemo } = await import("@/services/missions");
const { demoMany, hasMany } = await import("@/services/many");
const { resetCases } = await import("@/components/app/Simulate/demo");
const { companyStore, workerStore } = await import("@/services/settings");

beforeEach(() => { parar(); aparelho.localStorage.clear(); workerStore.clear(); companyStore.clear(); resetDemo(); });
test("enche as duas áreas, e desligar devolve o que a pessoa tinha", () => {
  workerStore.save({ apelido: "Lia" }); companyStore.save({ nome: "Loja da Lia" });
  demoMany(true); demoMany(true); // dois toques não perdem o que foi guardado
  assert.equal(hasMany(), true); assert.equal(getSnapshot().missions.length, 900); assert.equal(companyStore.get().unidades.length, 50);
  assert.equal(JSON.parse(aparelho.localStorage.getItem("ponto.demo")).missions.length, 900, "coube no espaço do navegador");
  demoMany(false);
  assert.equal(hasMany(), false); assert.equal(workerStore.get().apelido, "Lia"); assert.equal(companyStore.get().nome, "Loja da Lia"); assert.ok(getSnapshot().missions.length < 50);
});
test("Recomeçar também desfaz", () => { demoMany(true); resetDemo(); resetCases(); assert.equal(hasMany(), false); assert.equal(companyStore.get().unidades.length, 2); });
