/** 27/12/2026: o painel não tinha como segurar um ganho, dar acesso a outra pessoa nem ver o uso do aplicativo. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { ligarAparelho } from "../apoio/aparelho.js";

ligarAparelho();
const { earningsNow, holdEarning, pixNow, toDo } = await import("@/services/admin/pix");
const { retidosNow } = await import("@/services/admin/dinheiro");
const { adminNow } = await import("@/services/admin/store");
const { addAccess, setAccess } = await import("@/services/admin/owners");
const { usageNow } = await import("@/services/admin/uso");
const lista = () => JSON.parse(localStorage.getItem("ponto.donos"));

test("segurar um ganho tira o valor do próximo Pix e põe em Retidos, com registro", async () => {
  const p = pixNow().find((x) => toDo(x) && x.items.length > 1), [g] = earningsNow(p.conta).itens, antes = retidosNow().length;
  await assert.rejects(async () => holdEarning(p.conta, g.id, "curto"), (e) => e.code === "dado-invalido");
  await holdEarning(p.conta, g.id, "Conferindo as horas com a loja");
  const depois = pixNow().find((x) => x.id === p.id); assert.equal(depois.items.length, p.items.length - 1); assert.ok(Math.abs(p.total - depois.total - g.valor) < 0.01);
  assert.equal(retidosNow().length, antes + 1); assert.ok(retidosNow().some((x) => x.conta === p.conta && x.valor === g.valor && !x.feito));
  assert.ok(!earningsNow(p.conta).itens.some((x) => x.id === g.id)); assert.equal(adminNow().acoes[0].acao, "retido.reter");
});
test("dar acesso não repete e-mail; dono e você mesmo não são desativados; reativar devolve", async () => {
  await addAccess({ email: " Nova@Exemplo.com ", senha: "qualquer" }); const nova = lista().find((c) => c.email === "nova@exemplo.com"); assert.deepEqual([nova.dono, nova.situacao], [false, "ativa"]);
  await assert.rejects(addAccess({ email: "nova@exemplo.com", senha: "qualquer" }), (e) => e.code === "ja-tem-acesso");
  await setAccess({ id: nova.id, ativo: false, senha: "qualquer" }); assert.equal(lista().find((c) => c.id === nova.id).situacao, "desativada");
  await setAccess({ id: nova.id, ativo: true, senha: "qualquer" }); assert.equal(lista().find((c) => c.id === nova.id).situacao, "ativa");
  const dono = lista().find((c) => c.dono); await assert.rejects(setAccess({ id: dono.id, ativo: false, senha: "qualquer" }), (e) => ["voce-mesmo", "e-dono"].includes(e.code));
});
test("o uso soma o que mostra, e o filtro por área só traz a área", () => {
  const u = usageNow(30, ""); assert.equal(u.total, u.telas.reduce((t, x) => t + x.vezes, 0)); assert.equal(u.total, u.aparelhos.reduce((t, x) => t + x.vezes, 0));
  assert.ok(usageNow(30, "empresa").telas.every((t) => t.area === "empresa")); assert.ok(usageNow(7, "").total < u.total);
});
