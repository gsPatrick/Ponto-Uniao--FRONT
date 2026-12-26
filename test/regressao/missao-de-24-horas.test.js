/** 25/12/2026. Com a duração perto de 24 horas, a tela contava só o relógio: 25 horas viravam 1, quem chegava 13 horas depois era da véspera e 24 horas saía "8h às 8h". O par é API/test/regressao/missao-de-24-horas.test.js. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { fullTime, time } from "@/lib/missions";
import { arrival, readReport, reportHours, withDay } from "@/lib/relato";

const m = (start, hours) => ({ date: "2026-12-10", start, hours, rate: 20 }), extra = (hours) => ({ extra: { stage: "aceita", hours } });
const horas = (x, p, r) => reportHours(x, p, readReport(x, p, r));
test("com hora extra: 08:00 às 08:00 é um dia inteiro, e 25 horas pede o dia da saída", () => {
  const x = m(8, 23.5), r = { from: "08:00", to: "09:00" };
  assert.equal(horas(x, extra(0.5), { from: "08:00", to: "08:00" }), 24); assert.equal(horas(m(8, 4), {}, { from: "08:00", to: "08:00" }), 0);
  assert.deepEqual([readReport(x, extra(1.5), r).span, readReport(x, extra(1.5), r).days], [0, ["2026-12-10", "2026-12-11"]]);
  assert.deepEqual(["2026-12-10", "2026-12-11", "2026-12-15"].map((outDay) => horas(x, extra(1.5), { ...r, outDay })), [1, 25, 0]);
  assert.deepEqual([withDay(x, extra(1.5), 33), withDay(m(8, 4), {}, 12)], [{ outDay: "2026-12-11" }, {}]);
});
test("quem chega 13 horas depois do início chegou atrasado, e não na véspera", () => {
  assert.equal(arrival(m(8, 18), {}, "21:00"), 21); assert.equal(horas(m(8, 18), {}, { from: "21:00", to: "02:00" }), 5);
  assert.equal(arrival(m(0, 4), {}, "23:50").toFixed(3), (-10 / 60).toFixed(3)); assert.equal(arrival(m(0, 24), {}, "23:10").toFixed(3), (-50 / 60).toFixed(3));
});
test("24 horas exatas diz que termina no dia seguinte; as outras não mudam", () => {
  assert.deepEqual([m(8, 24), m(0, 24), m(8, 4), m(22, 6)].map(time), ["8h às 8h do dia seguinte", "0h às 0h do dia seguinte", "8h às 12h", "22h às 4h"]);
  assert.deepEqual([m(8, 24), m(22, 6)].map(fullTime), ["8h às 8h do dia seguinte", "22h às 4h do dia seguinte"]);
});
