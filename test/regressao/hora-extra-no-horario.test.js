/**
 * 26/12/2026: depois de aceitar a hora extra, o cartão da missão continuava com o fim antigo, e a frase de baixo já dizia o novo.
 * Agora o horário inclui a hora aceita. Pedida ou recusada, vale o combinado.
 */
import assert from "node:assert/strict";
import { test } from "node:test";
import { ligarAparelho } from "../apoio/aparelho.js";

ligarAparelho();
const { fullTime } = await import("@/lib/missions");

test("o horário da missão inclui a hora extra aceita", () => {
  const m = { date: "2026-12-26", start: 16, hours: 4 }, com = (stage) => ({ extra: { hours: 1, stage } });
  assert.equal(fullTime(m, com("aceita")), "16h às 21h");
  assert.equal(fullTime(m, com("recusada")), "16h às 20h");
  assert.equal(fullTime(m, com("pedida")), "16h às 20h");
  assert.equal(fullTime(m), "16h às 20h");
  assert.equal(fullTime({ ...m, start: 20 }, com("aceita")), "20h às 1h do dia seguinte");
});
