// Em Ganhos, um Pix que ainda não saiu mostrava o número interno do pedido como "Código no banco". E a lista de contestar vinha fora de ordem.
import test from "node:test";
import assert from "node:assert/strict";
import { byNewest, pixCode } from "../../lib/worker.js";

test("só o código do banco é chamado de código no banco", () => {
  assert.deepEqual(pixCode({ idBanco: "pix-1", fimAFim: null }), ["Código do pedido", "pix-1"]);
  assert.deepEqual(pixCode({ idBanco: "pix-1", fimAFim: "E123" }), ["Código no banco", "E123"]);
  assert.equal(pixCode({ idBanco: null }), null);
});

test("a missão mais nova vem primeiro", () => {
  const days = ["2026-12-22", "2026-12-24", "2026-12-12", "2026-12-16"].map((date) => ({ date }));
  assert.deepEqual(days.sort(byNewest).map((d) => d.date), ["2026-12-24", "2026-12-22", "2026-12-16", "2026-12-12"]);
});
