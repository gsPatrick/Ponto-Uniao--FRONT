/** 25/12/2026: cadastros, documentos, verificação, pessoas e empresas no painel. O que a equipe decide muda todas as páginas juntas, e a palavra "fraude" nunca chega a quem está do outro lado. */
import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { ligarAparelho } from "../apoio/aparelho.js";

ligarAparelho();
const cad = await import("@/services/admin/cadastros"), con = await import("@/services/admin/contas"), pix = await import("@/services/admin/pix"), din = await import("@/services/admin/dinheiro");
const { homeOf } = await import("@/services/admin/home"), { waiting } = await import("@/lib/admin/queues"), { adminStore } = await import("@/services/settings"), { adminNow, resetAdmin } = await import("@/services/admin/store"), { didText } = await import("@/lib/admin/log"), motivos = await import("@/lib/admin/reasons");
const volume = (v) => { adminStore.save({ volume: v }); resetAdmin(); }, total = () => waiting(homeOf(adminStore.get().volume).filas), codigo = (c) => (e) => e.code === c;
beforeEach(() => volume("comum"));

test("as filas têm o mesmo tamanho do Início em todo volume, e toda conta abre a ficha", () => {
  for (const v of ["novo", "poucos", "comum", "muitos"]) {
    volume(v); const q = { ...cad.queues(), ...con.queues() }, { filas } = homeOf(v);
    for (const [id, l] of Object.entries(q)) { assert.equal(l.length, filas[id].quantos, `${v} ${id}`); assert.equal(new Set(l.map((x) => x.id)).size, l.length); }
    for (const c of [...con.pessoasNow(), ...con.empresasNow()].slice(0, 40)) { const f = con.fichaOf(c.id); assert.equal(f.nome, c.nome); assert.equal(f.situacao, c.situacao); assert(!/undefined|NaN/.test(JSON.stringify(f)), c.id); }
  }
});
test("aprovar tira da fila, põe a pessoa em Autônomos e registra; ninguém decide duas vezes", () => {
  const antes = total(), x = cad.queues().cadastros.find((c) => c.area === "autonomo"), n = con.totalOf("autonomo"); cad.approveSignup(x.id);
  assert.equal(total(), antes - 1); assert.equal(con.pessoasNow()[0].nome, x.nome); assert.equal(con.totalOf("autonomo"), n + 1); assert.equal(adminNow().acoes[0].acao, "cadastro.aprovar");
  assert.throws(() => cad.denySignup(x.id, "O documento é de outra pessoa"), codigo("ja-decidido"));
});
test("pedir correção leva só o que falta, com o motivo de cada um", () => {
  const x = cad.queues().cadastros[0]; assert.throws(() => cad.fixSignup(x.id, {}), codigo("dado-invalido"));
  cad.fixSignup(x.id, { selfie: "Não dá para ler" }); const y = cad.cadastrosNow().cadastros.find((c) => c.id === x.id); assert.equal(y.motivo, "Selfie: não dá para ler"); assert.deepEqual(y.corrigir, ["selfie"]);
});
test("suspeita: a verificação entra na fila, a conta fica presa, e só as missões escolhidas caem", () => {
  volume("muitos"); const x = cad.queues().carteiras.find((c) => cad.bookingsOf(c.conta).futuras.length > 2), antes = cad.bookingsOf(x.conta).futuras, n = total();
  cad.suspectPaper(x.id, { recusa: "adulterado", nota: "As datas não batem", reservas: [antes[0].id] });
  assert.equal(total(), n, "sai de Documentos e entra em Verificação"); assert(cad.checkingIds().has(x.conta)); assert.equal(cad.bookingsOf(x.conta).futuras.length, antes.length - 1); assert(con.contaOf(x.conta).emVerificacao);
  const a = cad.queues().alertas.find((y) => y.alvo === x.id); cad.decideAlert(a.id, { decisao: "confirmar", nota: "Não respondeu ao nosso contato" }); assert(cad.checkingIds().has(x.conta), "confirmar não solta");
  cad.decideAlert(a.id, { decisao: "limpar", nota: "Mostrou o documento original", aceitar: true, funcoes: x.funcoes }); assert(!cad.alertsOf(x.conta).some((y) => y.id === a.id && y.situacao !== "limpo"));
  assert.equal(cad.cadastrosNow().carteiras.find((y) => y.id === x.id).feito, "aprovado"); assert.equal(cad.bookingsOf(x.conta).futuras.length, antes.length - 1, "a missão cancelada não volta");
});
test("recusar por erro de envio devolve o que valia antes, menos na procuração", () => {
  assert(cad.oldComesBack({ doc: "carteira", anterior: {} })); assert(!cad.oldComesBack({ doc: "procuracao", anterior: {} })); assert(!cad.oldComesBack({ doc: "carteira", anterior: null }));
});
test("nada do que a pessoa ou a loja lê fala em fraude, suspeita ou adulterado", () => {
  for (const t of [motivos.NEUTRAL, ...motivos.SENT.map((x) => x[2]), ...motivos.DENY.map((x) => x[1]), ...motivos.STOP.autonomo.map((x) => x[1]), ...motivos.STOP.empresa.map((x) => x[1]), ...motivos.BLOCK.map((x) => x[1])]) assert(!/fraud|suspeit|adulter/i.test(t), t);
});
test("empresa bloqueada, desativada e reativada volta bloqueada; liberar pede motivo e vale em Faturas", () => {
  const e = con.empresasNow().find((x) => x.situacao === "bloqueada"); con.stopAccount(e.id, "A empresa pediu"); assert.equal(con.contaOf(e.id).situacao, "desativada");
  con.resumeAccount(e.id); assert.equal(con.contaOf(e.id).situacao, "bloqueada"); assert.equal(con.contaOf(e.id).motivo, e.motivo); assert.throws(() => con.blockShop(e.id, false, "ok"), codigo("dado-invalido"));
  con.blockShop(e.id, false, "Conferi, e está tudo certo"); assert.equal(con.contaOf(e.id).situacao, "ativa"); assert.equal(din.blocksNow()[e.id].bloqueada, false);
  const livre = con.empresasNow().find((x) => x.situacao === "ativa"); con.blockShop(livre.id, true, "Endereço da loja em análise"); assert.equal(din.blocksNow()[livre.id].bloqueada, true);
});
test("trocar a chave: só com a conta desativada, com senha, e o Pix que falta vai para a nova, com alerta", () => {
  const p = pix.pixNow().find((x) => pix.toDo(x) && con.contaOf(x.conta).situacao === "desativada"), data = { tipo: "email", chave: "nova@exemplo.com", senha: "12345678", identidade: "A pessoa veio com o documento" };
  assert.throws(() => con.changeKey("p0", data), codigo("conta-ativa")); assert.throws(() => con.changeKey(p.conta, { ...data, senha: "1" }), codigo("senha-incorreta")); assert.throws(() => con.changeKey(p.conta, { ...data, chave: "nova" }), codigo("chave-invalida"));
  con.changeKey(p.conta, data); const q = pix.pixNow().find((x) => x.id === p.id); assert.equal(q.chave, "no•••@exemplo.com"); assert.equal(q.alerta.quem, "equipe"); assert(!JSON.stringify(q).includes("nova@")); assert.equal(pix.showKey(p.id), "nova@exemplo.com"); assert(!JSON.stringify(adminNow().acoes).includes("nova@exemplo.com"));
});
test("encerrar: com pendência não termina; devolver o saldo zera e tira da fila quando era só isso", () => {
  volume("muitos"); const reqs = con.queues().encerramentos, preso = reqs.find((x) => con.pendingOf(x.empresa.id).length); assert.throws(() => con.finishClosing(preso.empresa.id), codigo("empresa-com-pendencia"));
  const x = reqs.find((r) => con.fichaOf(r.empresa.id).saldo > 0), falta = con.pendingOf(x.empresa.id).length; con.giveBack(x.empresa.id, "123456"); assert(!con.pendingOf(x.empresa.id).some((p) => p.id === "saldo"));
  assert.equal(con.contaOf(x.empresa.id).situacao === "encerrada", falta === 1);
});
test("sócio, procurador e convidado: a ligação sai da fila, e só o procurador sem papel para de publicar", () => {
  volume("muitos"); const x = cad.queues().vinculos.find((v) => v.procuracao === "falta"); assert(cad.linkStops(x, "procurador")); assert(!cad.linkStops(x, "socio")); assert(!cad.linkStops({ ...x, procuracao: "ok" }, "procurador"));
  const n = total(); cad.setLink(x.id, "socio", "Falei com um sócio da empresa"); assert.equal(total(), n - 1); assert.equal(con.contaOf(x.empresa.id).gestores[0].vinculo, "socio");
});
test("toda ação daqui tem frase própria no registro", () => {
  for (const a of ["cadastro.ver", "cadastro.corrigir", "carteira.aceitar", "carteira.recusar", "alerta.fraude", "alerta.limpar", "alerta.confirmar", "reserva.cancelar", "empresa.vinculo", "documento.pedir", "documento.pedir-todos", "conta.ver", "conta.desativar", "conta.reativar", "empresa.bloquear", "empresa.liberar", "pix.trocar.equipe", "empresa.devolver-saldo", "empresa.encerrar", "empresa.desistir-encerramento"]) assert(!["Fez uma mudança", "Mexeu em uma conta", "Mexeu em uma empresa", "Tratou uma verificação", "Analisou um cadastro", "Analisou um documento"].includes(didText(a)), a);
});
test("no Dia comum nenhuma fila de pessoas fica sempre vazia, e a empresa que quer sair não é a primeira da lista de exemplo", () => {
  const q = { ...cad.queues(), ...con.queues() }; for (const id of ["cadastros", "revisoes", "documentos", "carteiras", "alertas", "vinculos", "encerramentos"]) assert(q[id].length > 0, id);
  assert.notEqual(q.encerramentos[0].empresa.id, "e0"); assert(con.pendingOf(q.encerramentos[0].empresa.id).length > 0);
});
test("corrigir a ligação pela ficha tira o gestor da fila, e a mesma ligação não entra duas vezes", () => {
  const x = cad.queues().vinculos[0], ficha = () => con.fichaOf(x.empresa.id).gestores.find((g) => g.id === x.gestor); assert.equal(ficha().vinculo, "");
  con.linkManager(x.empresa.id, x.gestor, "socio", "Falei com um sócio da empresa"); assert.equal(ficha().vinculo, "socio"); assert.equal(cad.queues().vinculos.length, 0);
  assert.throws(() => con.linkManager(x.empresa.id, x.gestor, "socio", "Falei com um sócio da empresa"), codigo("ja-esta")); con.linkManager(x.empresa.id, x.gestor, "procurador", "Está escrito no contrato social"); assert.equal(ficha().vinculo, "procurador");
});
// 26/12/2026: a devolução deixava uma marca que zerava o saldo para sempre, mesmo com dinheiro novo.
test("quem devolveu o saldo e desistiu de sair volta a ter saldo quando entra dinheiro", () => {
  const { id } = con.queues().encerramentos[0].empresa; con.giveBack(id, "123456"); assert.equal(con.fichaOf(id).saldo, 0); con.giveUpClosing(id);
  din.addBalance(con.fichaOf(id).unidades[0].id, 50, "Pagou por fora"); assert.equal(con.fichaOf(id).saldo, 50);
});
test("registros de acesso: só com motivo, sem dados da pessoa, e cada consulta fica no Registro", async () => {
  const { excluidasNow, seeAccess } = await import("@/services/admin/acessos"), { registroNow } = await import("@/services/admin/registro"), x = excluidasNow()[0], antes = registroNow().length;
  assert.throws(() => seeAccess(x.id, "ordem"), codigo("dado-invalido")); assert.equal(registroNow().length, antes);
  const r = seeAccess(x.id, "Ordem da Justiça, número 123"); assert(r.guardaMeses >= 6 && r.itens.length > 0); assert.deepEqual(Object.keys(r.itens[0]), ["ip", "entrouEm", "ultimoAcesso"]);
  const l = registroNow()[0]; assert.equal(registroNow().length, antes + 1); assert.equal(l.acao, "acesso.ver-registros"); assert.match(l.detalhe.motivo, /número 123/); assert.equal(didText(l.acao), "Viu os registros de acesso");
});
