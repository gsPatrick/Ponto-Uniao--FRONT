/** A base do painel com a API ligada, sem navegador: nada de exemplo, a tela é avisada, e a ficha lê documentos, pedidos e verificações da API. A API aqui é uma função. */
import assert from "node:assert/strict";
import { after, beforeEach, test } from "node:test";
import { ligarAparelho } from "../apoio/aparelho.js";

process.env.NEXT_PUBLIC_API = "sim";
ligarAparelho();
globalThis.document = Object.assign(new EventTarget(), { hidden: false, documentElement: { dataset: {} } });
Object.assign(window.location, { pathname: "/admin/autonomos", replace: () => {} });
const base = await import("../../services/live/base.js"), { forgetPeeks } = await import("../../services/live/espiar.js"), { adminNow, record, subscribeAdmin } = await import("../../services/admin/store.js"), { adminStore } = await import("../../services/settings.js");
const c = await import("../../services/admin/cadastros.js"), d = await import("../../services/admin/dinheiro.js"), { pixNow } = await import("../../services/admin/pix.js");

let feitos, mudos;
const json = (corpo, status = 200) => new Response(JSON.stringify(corpo), { status });
const voltas = async (n = 30) => { for (let i = 0; i < n; i++) await new Promise((r) => { setImmediate(r); }); };
const PEDIDO = { id: "d2", doc: "endereco", name: "Comprovante de endereço", state: "falta", pedido: true, motivo: "Mudou de casa", ate: "2027-01-10", enviadoEm: null, conta: "p1", de: { id: "p1", area: "autonomo", nome: "Ana Paiva" } };
const DOCS = [{ ...PEDIDO, id: "d1", doc: "identidade", name: "Documento com foto", state: "ok", pedido: false, resultado: "aprovar", enviadoEm: "2026-12-20T10:00:00.000Z", decididoEm: "2026-12-21T10:00:00.000Z" }, PEDIDO, { ...PEDIDO, id: "d3", name: "Procuração", ate: null, enviadoEm: "2026-12-22T10:00:00.000Z", resultado: "recusar", suspeita: true, decididoEm: "2026-12-23T10:00:00.000Z" }];
const CARTEIRA = { id: "c1", conta: "p1", nome: "Ana Paiva", situacao: "analise", funcoes: [{ id: "caixa", name: "Operador de caixa" }], aceitas: null, enviadaEm: "2026-12-24T10:00:00.000Z", anterior: null };
const ALERTA = { id: "a1", area: "autonomo", conta: "p1", empresa: null, nome: "Ana Paiva", origem: "carteira", docNome: "", nota: "As datas não batem", situacao: "aberto", trava: true, abertoEm: "2026-12-24T10:00:00.000Z", anterior: null };
const lista = (itens) => ({ itens, total: itens?.length ?? 0, proximo: null });
globalThis.fetch = async (url) => {
  const [caminho, busca = ""] = String(url).replace("/api/v1", "").split("?"), q = new URLSearchParams(busca);
  feitos.push(`${caminho}?${busca}`);
  if (caminho === "/equipe/eu") return json({ id: "e1", email: "admin@exemplo.com", nome: "Rui", dono: true });
  if (caminho === "/equipe/regras") return json({ versao: 1, regras: [], funcoes: [{ id: "caixa", nome: "Caixa" }], receber: {}, em: "", motivo: "" });
  if (caminho === "/conta/preferencias") return json({});
  if (mudos) return json(lista(null));
  if (caminho === "/equipe/documentos") return json(lista(q.get("conta") === "p1" ? DOCS : []));
  if (caminho === "/equipe/carteiras") return json(lista(q.get("conta") === "p1" ? [CARTEIRA] : []));
  if (caminho === "/equipe/alertas") return json(lista(q.get("conta") === "p1" || q.get("situacao") === "aberto" ? [ALERTA, { ...ALERTA, id: "a2", area: "empresa", conta: "g1", empresa: "e1", trava: false }] : []));
  if (caminho === "/equipe/pessoas/p1/reservas") return json({ agora: [], futuras: [{ id: "r1", status: "confirmada", role: "caixa", name: "Operador de caixa", date: "2026-12-30", start: 9, hours: 4, place: "Mercado", unit: "Centro" }] });
  return json(lista([]));
};
after(() => base.forgetAll()); // sem isto, uma falha deixaria o relógio da base andando
beforeEach(() => { base.forgetAll(); forgetPeeks(); localStorage.clear(); feitos = []; mudos = false; });

test("ligado: nada de exemplo, mesmo com outro volume escolhido em Simular", async () => {
  adminStore.save({ volume: "muitos" }); await base.refresh("admin"); await voltas();
  assert.deepEqual([adminNow().volume, adminNow().mudou, adminNow().acoes], ["novo", {}, []]);
  const lidos = [pixNow(), d.recargasNow(), d.saldosNow(), d.faturasNow(), d.retidosNow(), d.contestacoesNow(), ...Object.values(c.cadastrosNow())];
  assert.ok(lidos.every((l) => Array.isArray(l) && l.length === 0)); assert.equal(localStorage.getItem("ponto.admin"), null, "nada fica no aparelho");
});
test("ligado: quem ouve o painel é avisado quando a base ou uma lista muda, e o retrato só troca nessa hora", async () => {
  let vezes = 0; const sair = subscribeAdmin(() => { vezes += 1; }); await voltas();
  assert.ok(vezes > 0, "a base chegou"); const antes = adminNow(), de = vezes; assert.equal(adminNow(), antes, "o mesmo objeto enquanto nada muda");
  c.papersFor("p1"); await voltas(); assert.ok(vezes > de); assert.notEqual(adminNow(), antes, "a ficha é montada de novo");
  sair(); const fim = vezes; await base.refresh("admin"); assert.equal(vezes, fim, "saiu, não ouve mais");
});
test("ligado: ação sem ligação é recusada, e não finge que gravou", () => {
  assert.throws(() => record("contas", "conta.desativar", [{ id: "p1", nome: "Ana", patch: {} }]), { code: "nao-ligado" }); assert.deepEqual(adminNow().acoes, []);
});
test("ligado: a ficha lê documentos, carteira, o que foi pedido, verificações e missões marcadas", async () => {
  await base.refresh("admin"); for (const ler of [c.papersFor, c.askedFor, c.alertsOf, c.bookingsOf]) ler("p1"); c.checkingIds(); await voltas();
  assert.deepEqual(c.papersFor("p1").map((x) => [x.id, x.name, x.feito ?? "", !!x.suspeita]), [["d1", "Documento com foto", "aprovado", false], ["d3", "Procuração", "recusado", true], ["c1", "Carteira de trabalho", "", false]]);
  assert.deepEqual(c.askedFor("p1").map((x) => [x.documento, x.motivo, x.ate]), [["Comprovante de endereço", "Mudou de casa", "2027-01-10"]], "o que já foi enviado não aparece como pedido");
  assert.deepEqual(c.alertsOf("p1").map((x) => [x.docNome, x.situacao, x.empresa]).slice(0, 1), [["Carteira de trabalho", "aberto", null]]);
  assert.deepEqual([...c.checkingIds()], ["p1"], "alerta que não trava não deixa a conta em verificação");
  assert.deepEqual(c.bookingsOf("p1").futuras.map((x) => [x.role, x.start, x.hours, x.confirmou]), [["Operador de caixa", 9, 4, true]]);
  c.bookingsOf("g1"); await voltas(); assert.ok(!feitos.some((f) => f.includes("/pessoas/g1/")), "quem cuida de empresa não tem reserva: nada é perguntado");
  assert.deepEqual([c.papersFor(""), c.alertsOf(undefined)], [[], []]);
});
test("ligado: lista nula ou conta sem nada vira lista vazia", async () => {
  mudos = true; for (const ler of [c.papersFor, c.askedFor, c.alertsOf]) ler("p9"); c.cadastrosNow(); await voltas();
  assert.deepEqual([c.papersFor("p9"), c.askedFor("p9"), c.alertsOf("p9")], [[], [], []]); assert.deepEqual(c.cadastrosNow().alertas, []);
});
