/** Camiseta obrigatória: o check-in só abre depois que a equipe marca que a pessoa recebeu. */
import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { ligarAparelho } from "../apoio/aparelho.js";
import { parar } from "../apoio/relogio.js";

parar();
const aparelho = ligarAparelho();
const { ME, checkInManual, getSnapshot, resetDemo } = await import("@/services/missions");
const { demoNoShirt } = await import("@/services/profile");
const { workerStore } = await import("@/services/settings");
const { needsShirt, termsOf } = await import("@/lib/booking");
const { rulesNow } = await import("@/services/rules");
const { noShirt } = await import("@/components/worker/WorkerMission/say");

beforeEach(() => { parar(); aparelho.localStorage.clear(); resetDemo(); demoNoShirt(false); });
const minha = () => { const m = getSnapshot().missions.find((x) => !x.canceled && x.people.some((p) => p.id === ME && ["reservada", "confirmada"].includes(p.status))); return [m, m.people.find((p) => p.id === ME)]; };

// 28/12/2026: o cliente avisou que dava para trabalhar sem a camiseta. Causa: ela era só um pedido opcional, e o check-in não olhava para ela.
test("sem a marca de recebida, o check-in é recusado e a tela diz o que falta", async () => {
  const [m, eu] = minha(); assert(m, "o exemplo precisa ter uma missão marcada");
  assert.equal(noShirt(m, eu, workerStore.get()), false, "com a camiseta, nada muda");
  demoNoShirt(true);
  assert.equal(noShirt(m, eu, workerStore.get()), true);
  await assert.rejects(async () => checkInManual(m.id), (e) => e.code === "sem-camiseta" && e.status === 422);
  assert.notEqual(minha()[1].status, "presente");
});
test("quem já entrou, terminou ou teve a missão cancelada não vê o aviso", () => {
  const [m, eu] = minha(); demoNoShirt(true); const s = workerStore.get();
  for (const status of ["presente", "saiu", "faltou"]) assert.equal(noShirt(m, { ...eu, status }, s), false, status);
  assert.equal(noShirt({ ...m, canceled: true }, eu, s), false);
});
test("vale a regra da reserva; com a parte Camiseta desligada, ela não é pedida", () => {
  const [m, eu] = minha(), v = rulesNow().values; demoNoShirt(true);
  assert.equal(noShirt(m, { ...eu, rules: { ...termsOf(v), SHIRT_REQUIRED: false } }, workerStore.get()), false);
  assert.equal(needsShirt({ ...v, SHIRT: true, SHIRT_REQUIRED: true }), true);
  assert.equal(needsShirt({ ...v, SHIRT: false, SHIRT_REQUIRED: true }), false);
  assert.equal(needsShirt({ ...v, SHIRT: true, SHIRT_REQUIRED: false }), false);
});
