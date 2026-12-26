/** A base do painel sem a API: a demonstração continua com exemplo, guardada no aparelho, e a ficha lê o que as outras páginas mostram. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { ligarAparelho } from "../apoio/aparelho.js";

delete process.env.NEXT_PUBLIC_API;
ligarAparelho(); globalThis.fetch = () => { throw new Error("A demonstração não fala com a API."); };
const { adminNow, subscribeAdmin } = await import("../../services/admin/store.js"), c = await import("../../services/admin/cadastros.js"), { adminStore } = await import("../../services/settings.js");

test("demonstração: itens de exemplo, no volume escolhido, e o que muda fica no aparelho", () => {
  adminStore.save({ volume: "comum" }); assert.equal(adminNow().volume, "comum"); assert.equal(c.cadastrosNow().documentos.filter((x) => !x.feito).length, 3);
  let vezes = 0; const sair = subscribeAdmin(() => { vezes += 1; }), dono = c.cadastrosNow().documentos.find((x) => !x.feito && x.area === "autonomo").conta;
  c.askPaper({ area: "autonomo", quem: dono, nome: "Ana", documento: "Comprovante de endereço", motivo: "Mudou de casa agora", dias: 7 });
  assert.equal(vezes, 1); assert.equal(adminNow().acoes.length, 1); assert.ok(localStorage.getItem("ponto.admin")); sair();
  assert.deepEqual(c.askedFor(dono).map((x) => x.documento), ["Comprovante de endereço"]); assert.ok(c.papersFor(dono).length > 0);
  const [alerta] = c.cadastrosNow().alertas; assert.equal(c.alertsOf(alerta.empresa || alerta.conta)[0].id, alerta.id); assert.ok(c.checkingIds().has(alerta.empresa || alerta.conta));
});
