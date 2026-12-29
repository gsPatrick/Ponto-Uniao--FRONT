/** 29/12/2026: a camiseta é paga. Sem comprovante não pede, e o admin confere o Pix antes de separar. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { SHIRT_TABS, nextStep, stateText } from "@/lib/admin/requests";
import { shirtCost } from "@/lib/shirt";
import { ligarAparelho } from "../apoio/aparelho.js";

ligarAparelho();
const { demoNoShirt, orderShirt } = await import("@/services/profile"), { workerStore } = await import("@/services/settings");

test("o total soma a entrega só em casa, sem erro de centavo; de graça, nem a entrega", () => {
  const v = { SHIRT_PRICE: 49.99, SHIRT_DELIVERY: 12.31 };
  assert.deepEqual([shirtCost(v, "retirada").total, shirtCost(v, "entrega").total, shirtCost({ ...v, SHIRT_PRICE: 0 }, "entrega").total], [49.99, 62.3, 0]);
});
test("sem comprovante não pede; com ele, fica em conferência e entra na primeira aba do admin", async () => {
  demoNoShirt(true); await assert.rejects(async () => orderShirt("M", "retirada"), /comprovante/);
  await orderShirt("M", "retirada", { file: { name: "pix.pdf" }, total: 49.99 });
  const c = workerStore.get().camiseta; assert.deepEqual([c.estado, c.total, c.prazo], ["pagamento", 49.99, [10, 15]]);
  assert.equal(SHIRT_TABS[0][0], c.estado); assert.equal(nextStep(c).para, "pedida"); assert.equal(stateText(c), "Pix para conferir");
});
