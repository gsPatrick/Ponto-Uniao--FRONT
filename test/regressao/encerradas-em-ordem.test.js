/**
 * 26/12/2026: em Missões, Minhas, as encerradas vinham da mais antiga para a mais nova, ao contrário de "Já pagas".
 * Causa: a lista seguia a ordem das próximas. O que já passou agora usa newestFirst.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { ligarAparelho } from "../apoio/aparelho.js";

ligarAparelho();
const { newestFirst } = await import("@/lib/worker");

test("o que já passou vem da missão mais nova para a mais antiga, sem mexer na lista original", () => {
  const lista = [["2026-12-20", 17], ["2026-12-24", 8], ["2026-12-24", 17], ["2026-12-22", 17]].map(([date, start], id) => ({ m: { id, date, start } }));
  assert.deepEqual(newestFirst(lista).map((x) => x.m.id), [2, 1, 3, 0]);
  assert.deepEqual(lista.map((x) => x.m.id), [0, 1, 2, 3]);
});

test("as encerradas usam essa ordem", () => {
  assert.match(readFileSync("components/worker/WorkerMissions/WorkerMissions.js", "utf8"), /const ended = newestFirst\(/);
});
