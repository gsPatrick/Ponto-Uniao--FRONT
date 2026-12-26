/** Defeitos achados ao ligar o autônomo na API, em 26/12/2026. Dado estragado nunca derruba a tela nem vira "NaN dias". */
import { readFileSync } from "node:fs";
import { test } from "node:test";
import assert from "node:assert/strict";
import { ligarAparelho } from "../apoio/aparelho.js";

ligarAparelho();
const { shape } = await import("@/services/live/vazio");
const base = () => JSON.parse(readFileSync(new URL("../apoio/respostas/autonomo.json", import.meta.url), "utf8"));
const com = (estrago) => { const b = base(); estrago(b); return shape("autonomo", b); };
const DIA = /^\d{4}-\d\d-\d\d$/;

test("o dia do próximo Pix sempre é um dia, mesmo nulo, em texto ou sem os valores", () => {
  for (const s of [com((b) => { b.next.date = null; }), com((b) => { b.next.date = "logo"; b.next.items = []; }), com((b) => { b.next = null; }), com((b) => { delete b.next; })]) assert.match(s.next.date, DIA);
});
test("parte nula vale como parte que não veio, e o dia de hoje nunca é nulo", () => {
  const s = com((b) => { for (const k of Object.keys(b)) if (!["settings", "missions"].includes(k)) b[k] = null; });
  assert.match(s.day, DIA); assert.ok(!Object.entries(s).some(([k, v]) => v === null && k !== "pause"));
});
test("mudança dos termos estragada sai da lista, e as outras ficam", () => {
  const todas = base().settings.termos.mudancas.length;
  assert.equal(com((b) => { b.settings.termos.mudancas[0] = null; }).settings.termos.mudancas.length, todas - 1);
});
test("missão e valor sem função aparecem como outra função", () => {
  const s = com((b) => { b.missions[0].role = null; b.next.items[0].role = null; b.advances[0].items[0].role = null; });
  assert.deepEqual([s.missions[0].role, s.next.items[0].role, s.advances[0].items[0].role], ["outra", "outra", "outra"]);
});
test("valor sem o dia de receber não leva data estragada para a tela", () => {
  for (const due of [null, "", "logo"]) assert.ok(!("due" in com((b) => { b.next.items[0].due = due; }).next.items[0]), String(due));
});
