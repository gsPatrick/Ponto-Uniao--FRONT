/** 28/12/2026: o horário de atendimento era um campo para escrever. Agora são dias e horas, e a frase se escreve sozinha. */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { readHours, writeHours } from "@/lib/admin/openHours";

const linha = (days, from, to) => ({ days, from, to });
test("a frase sai certa, e volta nos mesmos dias e horas", () => {
  for (const [rows, frase] of [
    [[linha([0, 1, 2, 3, 4], 540, 1080)], "De segunda a sexta, das 9h às 18h"],
    [[linha([0, 1, 2, 3, 4], 540, 1110), linha([5], 540, 780)], "De segunda a sexta, das 9h às 18h30; sábado, das 9h às 13h"],
    [[linha([5, 6], 600, 840)], "Sábado e domingo, das 10h às 14h"],
    [[linha([0, 2, 4], 480, 720)], "Segunda, quarta e sexta, das 8h às 12h"],
    [[linha([0, 1, 2, 3, 4, 5, 6], 0, 1440)], "Todos os dias, 24 horas"],
    [[linha([0], 60, 90)], "Segunda, da 1h à 1h30"],
  ]) { assert.equal(writeHours(rows), frase); assert.deepEqual(readHours(frase), rows, frase); }
  assert.equal(writeHours([linha([], 540, 1080)]), "");
});
test("o que foi escrito de outro jeito não vira horário errado", () => {
  for (const t of ["", null, undefined, "Horário comercial", "De segunda a sexta, 9 às 18", "de sexta a segunda, das 9h às 18h", "Segunda, das 9h às 18h; oi"]) assert.equal(readHours(t), null, String(t));
});
test("ninguém escreve o horário à mão", () => {
  for (const f of ["AdminStart/StartSetup", "AdminSystem/topics/Contacts"]) { const s = readFileSync(new URL(`../../components/admin/${f}.js`, import.meta.url), "utf8"); assert.match(s, /<OpenHours /); assert.doesNotMatch(s, /<Field id="horario"/); }
});
