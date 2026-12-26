/**
 * 26/12/2026: no seguro, a missão escolhida era de 24/12 e o dia do acidente vinha preenchido com hoje. O pedido saía com dois dias que não batiam.
 * Agora o dia acompanha a missão, sem passar de hoje, até a pessoa trocar.
 */
import assert from "node:assert/strict";
import { test } from "node:test";
import { ligarAparelho } from "../apoio/aparelho.js";

ligarAparelho();
const { accidentDay } = await import("@/lib/worker");

test("o dia do acidente começa no dia da missão escolhida", () => {
  const lista = [{ id: "a", date: "2026-12-24" }, { id: "b", date: "2026-12-27" }];
  assert.equal(accidentDay(lista, "a", "2026-12-26"), "2026-12-24");
  assert.equal(accidentDay(lista, "b", "2026-12-26"), "2026-12-26");
  assert.equal(accidentDay(lista, "nenhuma", "2026-12-26"), "2026-12-26");
});
