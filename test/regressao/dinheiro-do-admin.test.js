/** 25/12/2026: recargas, saldos, faturas, retidos, contestados e ganho. O dinheiro muda em um lugar só, e a caixa do Início acompanha no centavo. */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { beforeEach, test } from "node:test";
import { ligarAparelho } from "../apoio/aparelho.js";

ligarAparelho();
const { gainOf, homeOf } = await import("@/services/admin/home");
const d = await import("@/services/admin/dinheiro");
const m = await import("@/lib/admin/money");
const { cleanCode, codeTime } = await import("@/lib/admin/pixCode");
const { waiting } = await import("@/lib/admin/queues");
const { adminNow, resetAdmin } = await import("@/services/admin/store");
const { adminStore } = await import("@/services/settings");

const c = (n) => Math.round(n * 100), casa = () => homeOf(adminStore.get().volume), codigo = (code) => (e) => e.code === code, MOTIVO = "Não achamos o Pix no extrato";
const volume = (v) => { adminStore.save({ volume: v }); resetAdmin(); }, unidade = (id) => d.saldosNow().find((u) => u.id === id), conferir = () => d.recargasNow().filter((r) => r.fase === "conferencia");
const bate = () => { const { caixa: k, conta } = casa(); assert.equal(c(k.naoESeu), c(k.empresas.saldo) + c(k.empresas.reservado) + c(k.pessoas.total)); assert.equal(c(conta.comeco) + c(conta.entrou.total) - c(conta.saiu.total), c(conta.fim)); };
beforeEach(() => volume("comum"));

test("a caixa do Início é a soma das unidades, e o extrato de cada uma soma o saldo dela, em todos os volumes", () => {
  for (const v of ["novo", "poucos", "comum", "muitos"]) {
    volume(v); const { caixa } = casa(), us = d.saldosNow(), soma = (l, f) => l.reduce((t, x) => t + c(f(x)), 0);
    assert.equal(c(caixa.empresas.saldo) - c(caixa.empresas.devendo), soma(us, (u) => u.saldo), v); assert.equal(c(caixa.empresas.reservado), soma(us, (u) => u.reservado)); bate();
    if (v !== "muitos") assert.equal(c(caixa.empresas.saldo), { novo: 0, poucos: 82000, comum: 1824000 }[v]);
    for (const e of new Set(us.slice(0, 12).map((u) => u.empresa.id))) { const { itens, unidades } = d.movesOfCompany(e); for (const u of unidades) assert.equal(soma(itens.filter((i) => i.unit === u.id), (i) => i.value), c(u.value), `${v} ${u.id}`); }
  }
});
test("confirmar recarga: o saldo recebe o que chegou, a fila diminui, e não confirma duas vezes", () => {
  const antes = casa(), [a, b] = conferir(), sa = unidade(a.unidade.id).saldo, sb = unidade(b.unidade.id).saldo;
  d.confirmTopUp(a.id); d.confirmTopUp(b.id, 180.5); const agora = casa();
  assert.equal(c(unidade(a.unidade.id).saldo), c(sa) + c(a.valor)); assert.equal(c(unidade(b.unidade.id).saldo), c(sb) + 18050);
  assert.equal(d.recargasNow().find((r) => r.id === b.id).fase, "diferente"); assert.equal(waiting(agora.filas), waiting(antes.filas) - 2);
  assert.equal(c(agora.conta.entrou.recargas), c(antes.conta.entrou.recargas) + c(a.valor) + 18050); assert.equal(c(agora.caixa.empresas.saldo), c(antes.caixa.empresas.saldo) + c(a.valor) + 18050); bate();
  assert.throws(() => d.confirmTopUp(a.id), codigo("ja-conferida")); assert.throws(() => d.refuseTopUp(a.id, MOTIVO), codigo("ja-conferida")); assert.equal(agora.acoes[0].acao, "recarga.confirmar");
});
test("o mesmo Pix não entra em duas recargas, e corrigir tudo libera o código", () => {
  const [a, b] = conferir(), code = "E1234567820261224123012345678901"; d.confirmTopUp(a.id, undefined, code); assert.equal(d.recargasNow().find((r) => r.id === a.id).codigoPix, code);
  assert.throws(() => d.confirmTopUp(b.id, undefined, code), (e) => e.code === "pix-repetido" && e.message.includes(a.nome)); assert.equal(d.recargasNow().find((r) => r.id === b.id).fase, "conferencia");
  const mov = d.movesOfCompany(a.empresa.id).itens.find((x) => x.topUp === a.id); d.fixBalance(a.empresa.id, mov.id, a.valor, MOTIVO, true); d.confirmTopUp(b.id, undefined, code);
  assert.ok(m.topUpSheet(d.recargasNow()).includes(code)); for (const r of d.recargasNow().filter((x) => x.codigoPix && x.id.startsWith("passada"))) assert.ok(codeTime(r.codigoPix), r.codigoPix);
});
test("o código sai do comprovante colado, e o que não é código não passa", () => {
  const code = "E1234567820261224123012345678901"; for (const t of [code, ` ${code.toLowerCase()}\n`, `ID da transação: ${code} Valor R$ 200,00`, `${code.slice(0, 9)} ${code.slice(9)}`]) assert.equal(cleanCode(t), code, t);
  assert.equal(codeTime(code).toISOString(), "2026-12-24T12:30:00.000Z"); for (const t of ["", "123", code.slice(1), `${code}9`, code.replace("20261224", "20261324"), code.replace("2026", "2099")]) assert.equal(codeTime(cleanCode(t)), null, t);
});
test("recusada não mexe no saldo, e se o dinheiro aparecer dá para confirmar", () => {
  const [r] = conferir(), s = unidade(r.unidade.id).saldo; assert.throws(() => d.refuseTopUp(r.id, "não"), codigo("dado-invalido")); d.refuseTopUp(r.id, MOTIVO);
  assert.equal(unidade(r.unidade.id).saldo, s); d.confirmTopUp(r.id); assert.equal(c(unidade(r.unidade.id).saldo), c(s) + c(r.valor));
});
test("pôr saldo e corrigir: nunca tira mais do que entrou, e avisa quanto falta quando a loja já gastou", () => {
  const u = d.saldosNow().find((x) => x.id === "u0"), e = u.empresa.id; d.addBalance(u.id, 100, "Cortesia do Ponto União"); const posto = d.movesOfCompany(e).itens.find((x) => x.kind === "adicionado"); assert.equal(posto.corrigivel, 100);
  d.fixBalance(e, posto.id, 40, "Entrou com o valor errado"); assert.equal(d.movesOfCompany(e).itens.find((x) => x.id === posto.id).corrigivel, 60); assert.equal(c(unidade(u.id).saldo), c(u.saldo) + 6000);
  assert.throws(() => d.fixBalance(e, posto.id, 61, "Entrou com o valor errado"), codigo("valor"));
  const recarga = d.movesOfCompany(e).itens.find((x) => x.kind === "recarga" && x.unit === u.id), falta = c(recarga.corrigivel) - c(unidade(u.id).saldo);
  assert.throws(() => d.fixBalance(e, recarga.id, recarga.corrigivel, "Entrou na loja errada"), (x) => x.code === "sem-fundo" && c(x.falta) === falta); d.fixBalance(e, recarga.id, recarga.corrigivel, "Entrou na loja errada", true);
  assert.equal(c(unidade(u.id).saldo), -falta); assert.equal(c(casa().caixa.empresas.devendo), falta); bate();
  assert(d.movesOfCompany(e).itens.filter((x) => ["missao", "estorno", "ajuste"].includes(x.kind)).every((x) => !x.corrigivel), "missão não se corrige por aqui");
});
test("retido e contestado: o que é da pessoa anda junto, e não se decide duas vezes", () => {
  const antes = casa().caixa.pessoas, [a, b] = d.retidosNow().filter((r) => !r.feito); assert.equal(c(antes.retido), c(a.valor) + c(b.valor));
  d.releaseHeld(a.id); assert.equal(c(casa().caixa.pessoas.total), c(antes.total), "liberar não muda o que é da pessoa"); assert.throws(() => d.cutHeld(b.id, b.valor + 1, "As horas foram menos"), codigo("desconto-alto"));
  d.cutHeld(b.id, 20, "As horas foram menos"); const depois = casa().caixa.pessoas; assert.equal(depois.retido, 0); assert.equal(c(depois.total), c(antes.total) - 2000); assert.throws(() => d.releaseHeld(b.id), codigo("ja-respondida"));
  const ganho = d.contestacoesNow().find((x) => !x.feito && x.tipo === "ganho"), fatura = d.contestacoesNow().find((x) => !x.feito && x.tipo === "fatura"), s = unidade(fatura.unit).saldo, r = { aceitar: true, resposta: "Você trabalhou mais" };
  d.answerDispute(ganho.id, { ...r, credito: 22 }); assert.equal(c(casa().caixa.pessoas.total), c(depois.total) + 2200);
  assert.throws(() => d.answerDispute(fatura.id, { ...r, credito: fatura.valor + 1 }), codigo("credito-alto")); d.answerDispute(fatura.id, { ...r, credito: 15 }); assert.equal(c(unidade(fatura.unit).saldo), c(s) + 1500); bate();
});
test("saldo acabando usa a recarga da própria fila, e some quando ela é confirmada", () => {
  const x = d.lowNow().itens.find((i) => i.recarga?.fase === "conferencia"); assert(conferir().some((r) => r.id === x.recarga.id && r.unidade.id === x.unidade.id)); d.confirmTopUp(x.recarga.id); assert(!d.lowNow().itens.some((i) => i.unidade.id === x.unidade.id));
});
test("bloquear e liberar pedem motivo e ficam no registro", () => {
  const f = d.faturasNow().find((x) => x.state === "vencida"); assert.throws(() => d.blockCompany(f.empresa, true, "oi"), codigo("dado-invalido")); d.blockCompany(f.empresa, true, "A loja não respondeu à equipe"); assert.deepEqual([d.blocksNow()[f.empresa.id].bloqueada, d.blocksNow()[f.empresa.id].origem], [true, "equipe"]);
  assert.throws(() => d.blockCompany(f.empresa, true, "A loja não respondeu à equipe"), codigo("situacao")); d.blockCompany(f.empresa, false, "Combinou o pagamento"); assert.equal(d.blocksNow()[f.empresa.id].bloqueada, false); assert.equal(adminNow().acoes[0].acao, "empresa.liberar");
});
test("Ganho: o mês é o do Início, as empresas somam a taxa e os meses somam o ano", () => {
  for (const v of ["novo", "poucos", "comum", "muitos"]) { volume(v); const meses = gainOf(v), { ganho } = casa(), mes = meses.at(-1); assert.equal(c(mes.total), c(ganho.total)); for (const x of meses) assert.equal(x.empresas.reduce((t, e) => t + c(e.taxa), 0), c(x.missoes), v); const ano = m.joinMonths(meses); assert.equal(c(ano.total), meses.reduce((t, x) => t + c(x.total), 0)); }
  assert.equal(m.againstText(110, 100).replace(/\u00a0/g, " "), "10% a mais que no mês anterior, de R$ 100,00");
});
test("listas e planilhas: busca por CNPJ sem pontos, ordem e nada que vire fórmula", () => {
  const all = d.recargasNow(), r = all[0]; assert(m.topUps(all, { tab: "conferir", kind: "todos", query: r.empresa.cnpj.replace(/\D/g, "") }).some((x) => x.id === r.id));
  const datas = m.bills(d.faturasNow(), { tab: "abertas", query: "" }).map((f) => f.vencimento); assert.deepEqual(datas, datas.toSorted());
  assert(m.topUpSheet([{ ...r, nome: "=SOMA(A1)" }]).includes('"\'=SOMA(A1)"')); assert(!/undefined|NaN/.test(m.billSheet(d.faturasNow()) + m.balanceSheet(d.saldosNow()) + m.topUpSheet(all)));
});

/** 27/12/2026: o painel não lembrava de cadastrar a chave Pix, e o dinheiro de empresa encerrada só aparecia na página da Efí. */
test("Recargas e Início lembram da chave Pix que falta, e Recargas mostra o dinheiro que não virou saldo", async () => {
  const ler = (f) => readFileSync(new URL(`../../${f}`, import.meta.url), "utf8");
  for (const f of ["components/admin/AdminMoney/AdminTopUps.js", "components/admin/AdminHome/AdminHome.js"]) assert.match(ler(f), /<NoKey \/>/, f);
  assert.match(ler("components/admin/AdminMoney/AdminTopUps.js"), /<Odd only=\{\["recarga-de-encerrada"/); assert.match(ler("services/live/acoes/admin-dinheiro.js"), /UNITS, ODD\]/);
});
// 28/12/2026: a recarga paga à mão parecia uma linha qualquer, e o comprovante ficava escondido dentro dela.
test("a recarga manual chama a atenção na fila, com Ver e Baixar o comprovante no próprio cartão", () => {
  const ler = (p) => readFileSync(p, "utf8"), lista = ler("components/admin/AdminMoney/AdminTopUps.js"), cartao = ler("components/admin/AdminMoney/Proof.js");
  assert.match(lista, /tab === "conferir" \? <ManualCard/); assert.match(lista, /<Band r=\{r\} \/>/); for (const t of [/Pagamento manual/, /get\("ver"\)/, /get\("baixar"\)/]) assert.match(cartao, t);
  const nome = m.proofName({ nome: "Padaria São João & Cia", informadaEm: "2026-12-28T15:00:00Z" }, { name: "Comprovante.pdf" }); assert.equal(nome, "comprovante-padaria-sao-joao-cia-2026-12-28.pdf");
});
