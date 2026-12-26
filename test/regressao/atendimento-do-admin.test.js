/** 25/12/2026: Suporte, notas, camisetas, dicas, Comunidade e Registro no painel. Cada decisão muda o menu, o Início e o Registro juntos, e quem foi denunciado nunca fica sabendo. */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { beforeEach, test } from "node:test";
import { ligarAparelho } from "../apoio/aparelho.js";

ligarAparelho();
const ate = await import("@/services/admin/atendimento"), com = await import("@/services/admin/comunidade"), reg = await import("@/services/admin/registro"), req = await import("@/lib/admin/requests"), cl = await import("@/lib/admin/community"), rl = await import("@/lib/admin/registry");
const { homeOf } = await import("@/services/admin/home"), { waiting } = await import("@/lib/admin/queues"), { adminStore } = await import("@/services/settings"), { adminNow, resetAdmin, ME } = await import("@/services/admin/store"), { didText } = await import("@/lib/admin/log"), { contaOf } = await import("@/services/admin/contas");
const volume = (v) => { adminStore.save({ volume: v }); resetAdmin(); }, total = () => waiting(homeOf(adminStore.get().volume).filas), codigo = (c) => (e) => e.code === c, me = { id: ME.id, nome: "Davi Moraes" };
beforeEach(() => volume("muitos"));

test("as filas batem com o Início em todo volume, e a de notas contestadas está nelas", () => {
  for (const v of ["novo", "poucos", "comum", "muitos"]) {
    volume(v); const q = { ...ate.queues(), ...com.queues() }, { filas } = homeOf(v); assert("avaliacoes" in q);
    for (const [id, l] of Object.entries(q)) assert.equal(l.length, filas[id].quantos, `${v} ${id}`);
    const caixa = ate.requestsNow().filter((p) => req.tabOf(p) === "esperando").length; assert.equal(caixa, ["suporte", "lgpd", "seguro", "contas"].reduce((t, id) => t + q[id].length, 0), v);
    assert(!/undefined|NaN/.test(JSON.stringify([ate.atendimentoNow(), com.comunidadeNow()])), v);
  }
});
test("responder tira de Esperando e registra; vazio não envia, e encerrado não recebe resposta", () => {
  const p = ate.queues().suporte[0], n = total(); assert.throws(() => ate.replyRequest(p.id, "  "), codigo("dado-invalido")); ate.replyRequest(p.id, "Já está certo.");
  const q = ate.requestsNow().find((x) => x.id === p.id); assert.equal(req.tabOf(q), "respondidos"); assert.equal(q.conversa.at(-1).texto, "Já está certo."); assert.equal(total(), n - 1); assert.equal(adminNow().acoes[0].acao, "pedido.responder");
  assert(!JSON.stringify(adminNow().acoes[0]).includes("Já está certo."), "a conversa não vai para o registro"); ate.closeRequest(p.id); assert.throws(() => ate.replyRequest(p.id, "Oi"), codigo("encerrado"));
});
test("reativar pela revisão muda a conta em Autônomos", () => {
  const p = ate.queues().contas[0]; assert.throws(() => ate.decideReview(p.id, true, ""), codigo("dado-invalido")); ate.decideReview(p.id, true, "Foi um engano nosso"); assert.equal(contaOf(p.conta).situacao, "ativa"); assert(!ate.queues().contas.some((x) => x.id === p.id));
});
test("a caixa de entrada não encerra empresa: só a página de Empresas, que confere o que falta", () => { for (const nome of ["returnBalance", "keepCompany", "giveBack"]) assert(!(nome in ate), nome); assert(ate.requestsNow().every((p) => p.fila !== "encerramentos")); });
test("retirar uma nota refaz a média; a única nota deixa sem média; ninguém decide duas vezes", () => {
  assert.deepEqual(ate.averages({ media: { nota: 3.8, quantas: 5 }, nota: { stars: 2 } }), { antes: 3.8, quantas: 5, depois: 4.3 }); assert.equal(ate.averages({ media: { nota: 1, quantas: 1 }, nota: { stars: 1 } }).depois, null);
  const n = ate.queues().avaliacoes[0], t = total(); ate.decideNote(n.id, true, "O comentário ofende"); assert.equal(total(), t - 1); assert.throws(() => ate.decideNote(n.id, false, "x"), codigo("ja-decidido"));
});
test("camisetas andam uma etapa por vez, e a que já mudou não prende as outras", () => {
  const [a, b] = ate.queues().camisetas.filter((c) => c.estado === "pedida"), t = total(); assert.throws(() => ate.moveShirts([a.id], "pronta"), codigo("etapa")); ate.moveShirts([a.id], "separada"); assert.equal(total(), t, "separada ainda espera a equipe");
  assert.deepEqual(ate.moveShirts([a.id, b.id], "separada"), { feitas: [b.id], falhas: [a.id] }); ate.moveShirts([a.id], "pronta"); assert.equal(total(), t - 1); ate.refuseShirt(b.id, "Este tamanho acabou"); assert.equal(total(), t - 2);
});
test("dica: publicar pede assunto, recusar pede motivo", () => {
  const [a, b] = com.queues().dicas; com.decideTip(a.id, "publicar", { assunto: "chegada" }); assert.equal(com.tipsNow().find((d) => d.id === a.id).situacao, "publicada"); com.decideTip(b.id, "recusar", { motivo: "Já existe uma dica assim" }); assert.equal(com.tipsNow().find((d) => d.id === b.id).situacao, "recusada");
});
test("Comunidade: tirar do ar pede motivo e vai para Fora do ar; devolver traz de volta", () => {
  const x = com.queues().comunidade.find((p) => p.tipo !== "perfil" && p.denuncias.length), t = total(); assert.throws(() => com.decidePost(x.id, "retirar", "")); com.decidePost(x.id, "retirar", "Foto ou texto impróprio");
  const y = com.postsNow().find((p) => p.id === x.id); assert.equal(total(), t - 1); assert(com.isOut(y) && cl.inTab(y, "fora")); com.decidePost(x.id, "publicar"); assert(!com.isOut(com.postsNow().find((p) => p.id === x.id)));
});
test("quem denunciou não existe nos dados, e o texto para a pessoa não fala de quem foi", () => {
  for (const x of com.postsNow()) for (const d of x.denuncias) assert(!["quem", "nome", "conta", "email", "de"].some((k) => k in d), Object.keys(d).join());
  assert.match(readFileSync("components/admin/AdminCommunity/PostSheet.js", "utf8"), /sem saber de denúncia/);
});
test("o Registro escreve frases, junta a ação de agora e filtra por assunto, pessoa e dia", () => {
  const p = ate.queues().suporte[0]; ate.replyRequest(p.id, "Oi"); const rows = reg.registroNow(); assert.match(rl.sentence(rows[0], me), /^Davi respondeu o pedido/); assert.equal(rows[0].nome, p.nome);
  const base = { kind: "todos", who: "", period: "sempre", day: "", query: "" }, so = (f) => rl.logList(rows, { ...base, ...f }, me); assert(so({ kind: "dinheiro" }).every((r) => rl.inGroup(r.acao, "dinheiro"))); assert(so({ who: "a2" }).length && so({ who: "a2" }).every((r) => r.quem.id === "a2"));
  assert(so({ period: "hoje" }).length < rows.length); assert(so({ query: p.nome }).length >= 1); for (const r of rows) assert(!/undefined|NaN|[a-z]+\.[a-z]+/.test(rl.sentence(r, me)), rl.sentence(r, me));
});
test("toda ação daqui tem frase própria", () => { for (const a of ["pedido.responder", "pedido.encerrado", "revisao.aceitar", "revisao.negar", "nota.retirar", "nota.manter", "camiseta.etapa", "dica.publicar", "dica.recusar", "comunidade.publicar", "comunidade.retirar", "comunidade.perfil-parar", "comunidade.perfil-liberar"]) assert(!/^(Fez uma|Mexeu|Tratou)/.test(didText(a)), a); });
// 26/12/2026: quem trocava um texto ou uma lista em Sistema não achava a mudança no Registro com o assunto "Sistema". O filtro procurava "conteudo.", e a ação se chama "conteudos.publicar".
test("trocar um texto em Sistema aparece no assunto Sistema do Registro", () => { assert(rl.inGroup("conteudos.publicar", "regras")); assert(rl.inGroup("conteudo.trocar", "regras")); assert(!rl.inGroup("conta.abrir", "regras")); });
