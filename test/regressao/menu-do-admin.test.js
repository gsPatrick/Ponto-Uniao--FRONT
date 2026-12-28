/** 25/12/2026: o menu do admin, as contagens e os links das filas saem de um lugar só, lib/admin/menu.js. */
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { test } from "node:test";
import { ligarAparelho } from "../apoio/aparelho.js";

ligarAparelho();
const { MENU, adminItems, barOf, hrefOf, menuCounts, siblings } = await import("@/lib/admin/menu");
const { QUEUES, adminNotices, waitOf, waiting } = await import("@/lib/admin/queues");
const { agendaOf } = await import("@/lib/admin/agenda");
const { homeOf } = await import("@/services/admin/home");
const { adminNow, record, resetAdmin } = await import("@/services/admin/store");
const { registroNow } = await import("@/services/admin/registro");
const { adminStore } = await import("@/services/settings");
const { stepTo, readNumber, sayRule, unitText } = await import("@/lib/admin/units");
const { RULE } = await import("@/lib/ruleList");
const paginas = MENU.flatMap((m) => m.pages), cheio = MENU.map((m) => ({ ...m, pages: m.pages.map((p) => ({ ...p, ready: true })) }));

test("toda fila tem uma página só, e página pronta existe de verdade", () => {
  for (const q of QUEUES) assert.equal(paginas.filter((p) => q.id in p.filas).length, 1, q.id);
  for (const p of paginas) assert.equal(p.ready, existsSync(`app/admin/(painel)${p.href.replace("/admin", "")}/page.js`), `${p.href}: ready precisa dizer se a página existe`);
});
test("a soma do menu cheio é o total do Início, e só página pronta vira link", () => {
  for (const v of ["novo", "poucos", "comum", "muitos"]) {
    adminStore.save({ volume: v }); const { filas, itens } = homeOf(v), n = menuCounts(filas, cheio);
    assert.equal(Object.values(n).reduce((a, b) => a + b, 0), waiting(filas), v);
    for (const r of [...agendaOf(itens, { prazoDosDados: 15 }), ...QUEUES]) { const h = hrefOf(r), p = paginas.find((x) => (r.fila || r.id) in x.filas); assert.equal(h, p.ready ? p.href + p.filas[r.fila || r.id] : ""); }
  }
});
test("menu em grupos, sem título repetido, e quatro lugares no celular", () => {
  const all = adminItems(cheio); assert.equal(all.length, 13); assert.deepEqual(all.filter((i) => i.first).map((i) => i.group), ["Dia a dia", "Dinheiro", "Pessoas", "Ajustes"]);
  assert.equal(barOf(all).length, 4); assert.equal(barOf(all)[0].href, "/admin"); assert.equal(barOf(all.slice(0, 5)).length, 5, "cabendo todos, não há Mais");
  assert.deepEqual(siblings("/admin", {}), []);
});
test("toda ação vai para o registro comum e muda o que o Início conta", () => {
  adminStore.save({ volume: "comum" }); resetAdmin(); const antes = homeOf("comum"), x = antes.itens.documentos[0];
  record("cadastros", "documento.aprovar", [{ id: x.id, nome: x.nome, alvo: x.conta, patch: { feito: "aprovado" } }]);
  const agora = homeOf("comum"); assert.equal(agora.filas.documentos.quantos, antes.filas.documentos.quantos - 1); assert.equal(waiting(agora.filas), waiting(antes.filas) - 1);
  assert.equal(registroNow()[0].acao, "documento.aprovar"); assert.equal(agora.acoes[0].nome, x.nome); assert.equal(adminNow().acoes.length, 1);
});
test("prazo da equipe: mostra o prazo quando existe, senão a espera, e atrasado não fura o sino desligado", () => {
  const now = new Date("2026-12-09T10:00:00"), desde = new Date(now - 3 * 36e5).toISOString();
  assert.deepEqual(waitOf({ desde }, now), { text: "Espera há\u00a03\u00a0horas".replace("há\u00a0", "há "), late: false });
  assert.deepEqual(waitOf({ desde, responderAte: "2026-12-09T09:00:00" }, now), { text: "Venceu hoje,\u00a09h", late: true });
  adminStore.save({ volume: "muitos" }); const { filas, itens } = homeOf("muitos"); assert(filas.suporte.ate); assert(filas.suporte.atrasado);
  assert(agendaOf(itens, { prazoDosDados: 15 }).some((r) => r.fila === "suporte" && r.when === "atrasado"));
  assert(!adminNotices(filas, { ...adminStore.get(), canalApp: false }).some((n) => n.title === "Pedidos de suporte"));
});
test("valores em português comum, com singular, e o toque anda no passo certo", () => {
  const t = (...a) => unitText(...a).replace(/\u00a0/g, " ");
  assert.deepEqual([t(1, "dias"), t(3, "dias"), t(10, "%"), t(1.5, "h"), t(48, "prazo"), t(30, "prazo"), t(18, "R$")], ["1 dia", "3 dias", "10%", "1 hora e 30 minutos", "2 dias", "30 horas", "R$ 18,00"]);
  assert.deepEqual([stepTo(24, -1, "prazo", { min: 1, max: 1440, step: 1 }), stepTo(24, 1, "prazo", { min: 1, max: 1440, step: 1 }), stepTo(18, 1, "R$", { min: 0, max: 1000, step: 0.01 }), stepTo(1000, 1, "R$", { min: 0, max: 1e6, step: 1 }), stepTo(10, 1, "%", { min: 0, max: 10, step: 0.01 })], [23, 48, 18.5, 1100, 10]);
  assert.deepEqual([readNumber("R$ 1.234,50"), readNumber("10"), readNumber("abc"), readNumber("")], [1234.5, 10, null, null]);
  for (const r of Object.values(RULE)) { const v = homeOf && r.options ? r.options[0][0] : r.list ? [r.min] : r.min; if (v !== undefined) assert(!/undefined|NaN|_/.test(sayRule(r, v)), r.id); }
});
