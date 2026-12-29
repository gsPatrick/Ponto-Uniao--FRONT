/** 28/12/2026: a pessoa toca no dia e vê a missão que reservou nele. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { ligarAparelho } from "../apoio/aparelho.js";

ligarAparelho();
const { firstDay, monthsOf, myDays } = await import("@/lib/myDays");
const minha = (id, date, extra) => ({ m: { id, date, ...extra }, me: { status: "reservada" } });

test("cada dia mostra só o que é dele: missões, pagas e turmas", () => {
  const c = myDays({ mine: [minha("a", "2027-01-25"), minha("b", "2027-01-25"), minha("c", "2027-01-26")], paid: [{ id: "p", date: "2026-11-03" }], classes: [{ id: "t", date: "2027-01-27" }] });
  assert.deepEqual(c.on("2027-01-25").missions.map(({ m }) => m.id), ["a", "b"]);
  assert.deepEqual([c.on("2026-11-03").paid.length, c.on("2027-01-27").classes.length, c.on("2027-01-28").missions.length], [1, 1, 0]);
  assert.deepEqual(c.marked, ["2026-11-03", "2027-01-25", "2027-01-26", "2027-01-27"]);
});
test("a paga que ainda está na lista não aparece duas vezes; a cancelada não ganha ponto, mas o dia conta dela", () => {
  const c = myDays({ mine: [minha("a", "2026-12-20"), minha("x", "2026-12-21", { canceled: true })], paid: [{ id: "a", date: "2026-12-20" }] });
  assert.equal(c.on("2026-12-20").paid.length, 0); assert.deepEqual(c.marked, ["2026-12-20"]); assert.equal(c.on("2026-12-21").missions.length, 1);
});
test("abre na próxima missão; sem próxima, em hoje; sem nada, os meses não quebram", () => {
  assert.equal(firstDay([minha("b", "2027-01-05"), minha("a", "2026-12-30")], "2026-12-28"), "2026-12-30");
  assert.equal(firstDay([], "2026-12-28"), "2026-12-28");
  assert.deepEqual(monthsOf([], "2026-12-28", "2027-01-02"), { first: "2026-12", last: "2027-01" });
  assert.deepEqual(monthsOf(["2026-10-02", "2027-02-01"], "2026-12-28", "2027-01-02"), { first: "2026-10", last: "2027-02" });
});
