/** Partes desligadas, metas das conquistas, listas do painel e a pontuação que vale só para missão nova. */
import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { ligarAparelho } from "../apoio/aparelho.js";
import { parar, semDemora } from "../apoio/relogio.js";

parar();
const aparelho = ligarAparelho();
const { advance, finishTraining, getSnapshot, ME, resetDemo } = await import("@/services/missions");
const { orderShirt } = await import("@/services/profile"), { classesNow, joinClass } = await import("@/services/classes");
const { publishRules, resetRules, rulesNow } = await import("@/services/rules");
const { score } = await import("@/lib/worker"), metas = (await import("@/lib/metas")).default;
const { FIRST_RULES } = await import("@/lib/rules"), { ROLES } = await import("@/lib/missions");
const { choices, nameIn } = await import("@/lib/config/listas"), arrumar = (await import("@/lib/config/arrumar")).default, INICIAL = (await import("@/lib/config/inicial")).default;
const autonomo = (await import("@/lib/regras-texto/autonomo")).default;
const { workerStore } = await import("@/services/settings");

beforeEach(() => { aparelho.localStorage.clear(); resetRules(); resetDemo(); workerStore.save({ camiseta: null, turmas: null }); });
const trocar = (values) => semDemora(publishRules({ values, reason: "Teste" })); // sem isto, o relógio parado prende o teste
const DESLIGADA = { code: "modulo-desligado", status: 422 };

test("desligada, a parte recusa o pedido novo com o código da API", async () => {
  await trocar({ SHIRT: false, CLASSES: false, ADVANCE: false, COURSES: false });
  assert.throws(() => orderShirt("M", "retirada"), DESLIGADA); assert.throws(() => joinClass(classesNow()[0].id), DESLIGADA);
  assert.throws(() => advance([{ pay: 10 }]), DESLIGADA); assert.throws(() => finishTraining("higiene"), DESLIGADA);
  const s = getSnapshot(); assert.equal(workerStore.get().camiseta, null); assert.ok(!s.advances?.length);
});
test("função que ainda pede curso não deixa a pessoa presa quando os cursos desligam", async () => {
  await trocar({ COURSES: false }); const pede = ROLES.find((r) => r.training).id;
  finishTraining(pede); assert.ok(getSnapshot().worker.trainings.includes(pede));
});
test("as metas trocadas no painel são as da API, com o nome e o texto certos", async () => {
  const api = await import(new URL("../../../Ponto-Uniao--API/src/config/conteudo/metas.js", import.meta.url));
  for (const [feitas, funcoes, pix, nota, cinco, cursos] of [[[1, 10, 25, 50, 100], 3, 5, 4.8, [10, 30], [1, 3]], [[2, 7, 20, 60, 1000], 1, 1, 5, [1, 2], [2, 4]]]) {
    const daApi = api.metas({ META_MISSOES: feitas, META_FUNCOES: funcoes, META_PIX: pix, META_NOTA: nota, META_CINCO: cinco, META_CURSOS: cursos }, 15).map(({ group, name, text, max }) => ({ group, name, text, max }));
    const daqui = metas({ GOAL_DONE: feitas, GOAL_ROLES: funcoes, GOAL_PAYOUTS: pix, GOAL_RATING: nota, GOAL_FIVES: cinco, GOAL_COURSES: cursos }, 15).map(({ group, name, text, max }) => ({ group, name, text, max }));
    assert.deepEqual(daqui, daApi); assert.equal(daqui.length, 16);
  }
});
test("item desligado some da escolha, continua para quem já tinha e guarda o nome", () => {
  const ligados = [["pe", "A pé"]], desligados = [["moto", "Moto"]];
  assert.deepEqual(choices(ligados, "", desligados), ligados); assert.deepEqual(choices(ligados, "moto", desligados), [["pe", "A pé"], ["moto", "Moto"]]);
  assert.deepEqual(choices(["Vendas"], ["Vendas", "Entregas"]), [["Vendas", "Vendas"], ["Entregas", "Entregas"]]);
  assert.equal(nameIn(ligados, "moto", desligados), "Moto"); assert.equal(nameIn(ligados, "nave", desligados, "Outro motivo"), "Outro motivo");
});
test("lista quebrada ou vazia não tira da pessoa o jeito de responder", () => {
  const v = arrumar({ motivos: { falta: [], ganho: [["Horas", "Horas"], null, ["x"]] }, limites: { justificativa: 0, apresentacao: 90 }, camiseta: { local: "Local: a definir" } });
  assert.deepEqual(v.motivos.falta, INICIAL.motivos.falta); assert.deepEqual(v.motivos.ganho, [["Horas", "Horas"]]);
  assert.equal(v.limites.justificativa, 400); assert.equal(v.limites.apresentacao, 90); assert.equal(v.camiseta.local, "");
});
/** 25/12/2026: em "só missão nova", a demonstração usava os pesos de agora para tudo, e a API, a média dos pesos de cada missão. */
test("pontuação: em todos valem os pesos de agora; em novas, a média dos pesos de cada missão", async () => {
  const feita = (id, ruleVersion) => ({ id, role: "caixa", date: "2026-12-01", start: 8, hours: 4, rate: 10, ruleVersion, people: [{ id: ME, status: "finalizada" }] });
  const eu = (missions) => ({ worker: { rating: 5, done: missions.length, trainings: [] }, missions }), max = (d) => score(d).parts.map((p) => p.max);
  const pesos = { WEIGHT_RATING: 70, WEIGHT_PRESENCE: 20, WEIGHT_DONE: 10, VETERAN: 5 };
  await trocar(pesos); assert.deepEqual(max(eu([feita("a", 1)])), [70, 20, 10]);
  await trocar({ SCORE_FOR: "novas" }); const { version } = rulesNow();
  assert.deepEqual(max(eu([feita("a", 1)])), [40, 40, 20]); assert.deepEqual(max(eu([feita("a", version)])), [70, 20, 10]);
  assert.deepEqual(max(eu([])), [70, 20, 10], "sem missão nenhuma, os de agora");
  // Uma de cada: 55, 30 e 15. A experiência fica cheia em 15 missões.
  const duas = score(eu([feita("a", 1), feita("b", version)])); assert.deepEqual(duas.parts.map((p) => p.max), [55, 30, 15]); assert.match(duas.parts[2].text, /de 15 missões/); assert.equal(duas.value, 55 + 30 + 2);
  // Três feitas e só uma na lista: as que já saíram dela contam na primeira versão.
  assert.deepEqual(max({ worker: { rating: 5, done: 3, trainings: [] }, missions: [feita("b", version)] }), [50, 33, 17]);
  assert.equal(score({ ...eu([]), numeros: { pontuacao: { value: 7, parts: [] } } }).value, 7, "com a API, vale a conta dela");
});
test("Regras não fala de parte desligada", () => {
  const ler = (r) => autonomo({ ...FIRST_RULES, EXCEPTIONS: [], SEALS: [], SCORE: [], ...r });
  assert.match(JSON.stringify(ler({})), /antecipar/i);
  const sem = ler({ ADVANCE: false, COURSES: false, CLASSES: false }), tudo = JSON.stringify(sem);
  assert.doesNotMatch(tudo.replace(/"words":"[^"]*"/g, ""), /antecip|curso|carteira/i); assert.ok(sem.some((t) => t.title === "Documentos e verificação"));
  assert.ok(sem.every((t) => t.points.every(Boolean)));
});
// 25/12/2026: sem missão, a função caía na regra da versão 1. Tirado o curso no painel, o Perfil ainda pedia o curso e mostrava a aba Cursos.
test("função sem missão segue a regra de agora; a missão já publicada segue a dela", async () => {
  const { jobOf } = await import("@/lib/booking"), pede = ROLES.find((r) => r.training).id;
  await trocar({ ROLES: ROLES.map(({ training: _, ...r }) => r) });
  assert.ok(!jobOf({ role: pede }).training); assert.ok(jobOf({ id: "m", role: pede, ruleVersion: 1 }).training);
});
