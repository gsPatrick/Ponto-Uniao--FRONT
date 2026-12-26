/**
 * 26/12/2026: uma missão de semanas atrás, sem nota, ocupava o destaque do Início e escondia a próxima reserva.
 * Causa: qualquer missão feita sem nota pedia a nota ali. Agora vale por alguns dias, na regra "Pedir nota no Início", editável no painel.
 */
import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { ligarAparelho } from "../apoio/aparelho.js";

ligarAparelho();
const { asksRating } = await import("@/lib/worker"), { applyRules } = await import("@/lib/rules");
const feita = { status: "finalizada" }, em = (date, me = feita) => asksRating({ date }, me, "2026-12-26");
afterEach(() => applyRules({}));

test("pede a nota até 7 dias depois, e não antes nem depois disso", () => {
  assert.equal(em("2026-12-26"), true); assert.equal(em("2026-12-19"), true); assert.equal(em("2026-12-18"), false);
});
test("já avaliada, dispensada ou ainda em andamento não pede", () => {
  for (const me of [{ ...feita, storeRating: 4 }, { ...feita, storeRating: 0 }, { status: "presente" }]) assert.equal(em("2026-12-26", me), false);
});
test("a equipe muda o prazo; com 0, o Início não pede", () => {
  applyRules({ RATE_ASK_DAYS: 30 }); assert.equal(em("2026-12-01"), true);
  applyRules({ RATE_ASK_DAYS: 0 }); assert.equal(em("2026-12-26"), false);
});
