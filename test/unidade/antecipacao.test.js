/** A conta e o prazo da antecipação e o dia do repasse, sem tela. Os mesmos casos da API: os dois lados têm de dar igual. */
import assert from "node:assert/strict";
import { test } from "node:test";

const { fillWeeks, payoutOf, quoteAdvance } = await import("@/lib/advance");
const R = { ADVANCE_FEE: 2, ADVANCE_DAYS: 1, ADVANCE_UNTIL: 22 };
const conta = (reais, regras) => quoteAdvance(reais.map((pay) => ({ pay })), { ...R, ...regras }, "2026-12-09");
const ate = (dia, regras) => quoteAdvance([], { ...R, ...regras }, dia).until;

test("taxa em porcentagem, arredondada uma vez sobre o total", () => {
  assert.deepEqual([0, 0.01, 80, 152.25, 1799.73].map((v) => conta([v]).fee), [0, 0, 1.6, 3.05, 35.99]);
  assert.equal(conta([0.2, 0.2, 0.2]).fee, 0.01, "arredondar missão por missão daria zero");
  assert.equal(conta([80], { ADVANCE_FEE: 0 }).fee, 0); assert.equal(conta([81], { ADVANCE_FEE: 1.85 }).fee, 1.5);
});
test("custo mais o que a pessoa recebe é sempre o que ela escolheu", () => {
  for (const pct of [0, 1.85, 2, 33.33, 100]) for (let c = 0; c < 20000; c += 37) {
    const q = conta([c / 100], { ADVANCE_FEE: pct });
    assert.equal(Math.round(q.fee * 100) + Math.round(q.net * 100), c); assert(q.net >= 0);
  }
});
test("prazo: próximo dia útil às 22h, pulando fim de semana e feriado", () => {
  assert.deepEqual(["2026-12-23", "2026-12-24", "2026-12-31", "2027-02-05"].map((d) => ate(d)), ["2026-12-24T22:00", "2026-12-28T22:00", "2027-01-04T22:00", "2027-02-10T22:00"]);
  assert.equal(ate("2026-12-24", { ADVANCE_UNTIL: 9, ADVANCE_DAYS: 3 }), "2026-12-30T09:00");
});
test("dia do repasse: sempre depois de hoje, de 1 a 7 dias", () => {
  for (let dia = 0; dia < 7; dia++) for (let n = 1; n <= 31; n++) {
    const hoje = `2026-12-${String(n).padStart(2, "0")}`, r = payoutOf(hoje, dia, "manter"), falta = (Date.parse(r) - Date.parse(hoje)) / 864e5;
    assert.equal(new Date(`${r}T00:00:00Z`).getUTCDay(), dia); assert(falta >= 1 && falta <= 7);
  }
});
test("dia do repasse em feriado: Natal e Ano-Novo caem na sexta, e o Pix muda de dia como na API", () => {
  assert.deepEqual(["2026-12-24", "2026-12-26"].map((d) => payoutOf(d, 5, "depois")), ["2026-12-28", "2027-01-04"]);
  assert.deepEqual(["2026-12-22", "2026-12-24", "2026-12-26"].map((d) => payoutOf(d, 5, "antes")), ["2026-12-24", "2026-12-31", "2026-12-31"]);
  assert.equal(payoutOf("2026-12-14", 6), "2026-12-19");
});
test("semanas do gráfico: vazia entra no buraco, e nenhum Pix some", () => {
  const pix = (date) => ({ date, items: [], total: 1 }), dias = (l) => l.map((w) => w.date + (w.empty ? " vazia" : ""));
  assert.deepEqual(dias(fillWeeks([pix("2026-12-04"), pix("2026-11-20")], { date: "2026-12-11" }, 1)), ["2026-11-20", "2026-11-27 vazia", "2026-12-04", "2026-12-11"]);
  assert.equal(fillWeeks([], { date: "2026-12-11" }, 6).length, 6);
});
