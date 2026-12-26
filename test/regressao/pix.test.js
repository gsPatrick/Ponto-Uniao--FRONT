/** 25/12/2026: a página de Pix do admin. O dinheiro muda em um lugar só, e nada sai com a chave trocada sem conferir. */
import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { ligarAparelho } from "../apoio/aparelho.js";

ligarAparelho();
const { homeOf } = await import("@/services/admin/home");
const pix = await import("@/services/admin/pix");
const { KINDS, flagsOf, isLate, partError, pixList, pixSheet, reais, sumPix, tabOf, whenText } = await import("@/lib/admin/pix");
const { pixWaiting, toPay, waiting } = await import("@/lib/admin/queues");
const { MENU, hrefOf } = await import("@/lib/admin/menu");
const { didText } = await import("@/lib/admin/log");
const { adminStore } = await import("@/services/settings");
const { resetAdmin } = await import("@/services/admin/store");

const c = (n) => Math.round(n * 100), casa = () => homeOf(adminStore.get().volume), um = (f) => pix.pixNow().find(f), codigo = (code) => (e) => e.code === code;
const volume = (v) => { adminStore.save({ volume: v }); resetAdmin(); };
const batem = () => { const { caixa, filas } = casa(); assert.equal(c(caixa.naoESeu), c(caixa.empresas.saldo) + c(caixa.empresas.reservado) + c(caixa.pessoas.total)); { const { conta: k } = casa(); assert.equal(c(k.comeco) + c(k.entrou.total) - c(k.saiu.total), c(k.fim)); }
  assert.equal(c(caixa.pessoas.naFila) + c(filas.pixComFalha.total ?? 0), c(toPay(filas))); };
beforeEach(() => volume("comum"));

test("marcar um Pix muda o Início, o menu, a caixa e o registro juntos", () => {
  const antes = casa(), p = um((x) => pix.toDo(x) && !x.alerta), n = pixWaiting(antes.filas);
  assert.deepEqual(pix.payPix([p.id]), { feitos: [p.id], falhas: [] });
  const depois = casa();
  assert.equal(waiting(depois.filas), waiting(antes.filas) - 1); assert.equal(pixWaiting(depois.filas), n - 1);
  assert.equal(c(toPay(depois.filas)), c(toPay(antes.filas)) - c(p.total)); assert.equal(c(depois.conta.saiu.pix), c(antes.conta.saiu.pix) + c(p.total));
  assert.equal(c(depois.caixa.naoESeu), c(antes.caixa.naoESeu) - c(p.total)); assert.equal(depois.acoes[0].acao, "pix.feito"); assert.equal(depois.acoes[0].nome, p.nome); batem();
  assert.throws(() => pix.payPix([p.id]), codigo("situacao"), "não marca duas vezes");
});
test("vários de uma vez: um que não pode não impede os outros, e repetido conta uma vez", () => {
  const livres = pix.pixNow().filter((x) => pix.toDo(x) && !x.alerta).slice(0, 3), preso = um((x) => pix.toDo(x) && x.alerta), r = pix.payPix([...livres.map((x) => x.id), livres[0].id, preso.id]);
  assert.equal(r.feitos.length, 3); assert.deepEqual(r.falhas.map((f) => f.nome), [preso.nome]); batem();
});
test("chave trocada: só com a conferência daquela troca", () => {
  const p = um((x) => pix.toDo(x) && x.alerta);
  assert.throws(() => pix.payPix([p.id])); assert.throws(() => pix.payPix([p.id], { [p.id]: "2020-01-01T00:00:00.000Z" }), "conferência de uma troca antiga não vale");
  assert.equal(pix.payPix([p.id], { [p.id]: p.alerta.trocadaEm }).feitos.length, 1); assert.equal(casa().filas.pixComAlerta.quantos, 0);
});
test("devolvido volta para a pessoa, e mandar de novo guarda a taxa do pedido", () => {
  const p = um((x) => x.situacao === "pago" && x.early), antes = casa();
  assert.throws(() => pix.returnedPix(p.id, "abc"), codigo("dado-invalido")); pix.returnedPix(p.id, "Conta encerrada");
  assert.equal(um((x) => x.id === p.id).situacao, "falhou"); assert.equal(c(casa().conta.saiu.pix), c(antes.conta.saiu.pix) - c(p.total)); assert.equal(c(casa().ganho.antecipacoes.taxa), c(antes.ganho.antecipacoes.taxa) - c(p.fee)); batem();
  assert.throws(() => pix.returnedPix(p.id, "Conta encerrada"), codigo("ainda-nao-pago"));
  pix.resendPix(p.id); const n = um((x) => x.id === p.id); assert.equal(n.situacao, "enviando"); assert.equal(n.fee, p.fee); assert.equal(n.total, p.total); assert(n.pedidoEm); batem();
  assert.throws(() => pix.resendPix(p.id), codigo("situacao")); pix.payPix([p.id]); assert.equal(c(casa().conta.saiu.pix), c(antes.conta.saiu.pix)); batem();
});
test("Pix parado: não entra em marcar; soltar pede a conferência; assumir pede senha e motivo", () => {
  volume("muitos"); const espera = um((x) => x.espera?.motivo === "chave"), limite = um((x) => x.espera?.motivo === "limite");
  assert.throws(() => pix.payPix([limite.id])); assert.throws(() => pix.releasePix(espera.id, "outra"), codigo("conferir-chave")); assert.throws(() => pix.releasePix(limite.id), codigo("situacao"));
  pix.releasePix(espera.id, espera.alerta.trocadaEm); assert.equal(um((x) => x.id === espera.id).situacao, "pago");
  assert.throws(() => pix.assumePix(limite.id, "123", "Limite baixo"), codigo("senha-incorreta")); assert.throws(() => pix.assumePix(limite.id, "12345678", "a"), codigo("dado-invalido"));
  pix.assumePix(limite.id, "12345678", "Limite baixo"); assert(pix.toDo(um((x) => x.id === limite.id))); assert.equal(pix.payPix([limite.id]).feitos.length, 1); batem();
});
test("a chave inteira: escondida na lista e na planilha, registrada a cada consulta, nunca guardada", () => {
  for (const v of ["comum", "muitos"]) { volume(v); for (const p of pix.pixNow()) { assert.match(p.chave, /•••/); assert(!("chaveInteira" in p)); } }
  volume("comum"); const p = um(pix.toDo), chave = pix.showKey(p.id); assert(!chave.includes("•")); assert.equal(casa().acoes[0].acao, "pix.ver-chave");
  assert(!pixSheet(pix.pixNow()).includes(chave)); assert(!localStorage.getItem("ponto.admin").includes(chave));
  assert.throws(() => pix.showKey(um((x) => x.situacao === "pago").id), codigo("situacao"));
});
test("lista: vence antes vem primeiro, busca sem acento, filtros somam o que o Início mostra", () => {
  for (const v of ["comum", "muitos"]) {
    volume(v); const todos = pix.pixNow(), { filas } = casa(), abrir = (id) => { const q = new URLSearchParams(hrefOf({ id }).split("?")[1]); return pixList(todos, { tab: q.get("aba") || "fazer", kind: q.get("tipo") || "todos", query: "" }); };
    for (const id of Object.keys(MENU.flatMap((m) => m.pages).find((p) => p.href === "/admin/pix").filas)) { assert.equal(abrir(id).length, filas[id].quantos, `${v} ${id}`); assert.equal(c(sumPix(abrir(id))), c(filas[id].total), `${v} ${id}`); }
    const lista = pixList(todos, { tab: "fazer", kind: "todos", query: "" }), fim = lista.map((p) => Date.parse(p.ate || `${p.date}T23:59:59`)); assert.deepEqual(fim, fim.toSorted((a, b) => a - b));
    for (const p of todos) { assert(!/undefined|NaN|Invalid/.test(whenText(p) + flagsOf(p).join()), p.id); assert(tabOf(p)); assert.equal(c(p.items.reduce((t, i) => t + i.pay, 0)), c(p.total) + c(p.fee) + c(p.voltou) + c(p.taxaVoltou), "missões menos a taxa"); }
    if (v === "muitos") assert(isLate(lista[0]));
  }
  volume("comum"); assert(pixList(pix.pixNow(), { tab: "fazer", kind: "todos", query: "celia" }).every((p) => p.nome.startsWith("Célia"))); assert.equal(KINDS[0][0], "todos");
});
test("cada ação de Pix tem frase própria no registro", () => { for (const a of ["feito", "devolvido", "reenviar", "soltar", "assumir", "ver-chave"]) assert.notEqual(didText(`pix.${a}`), "Mexeu em um Pix", a); });

/** 25/12/2026: o banco pode devolver só uma parte, e mais de uma vez. O valor mandado é a soma até agora. */
test("devolução de parte: continua feito, a parte volta para a pessoa com a taxa dela, e a soma não conta duas vezes", () => {
  const p = um((x) => x.situacao === "pago" && x.early), antes = casa(), ver = () => um((x) => x.id === p.id), taxa = (v) => Math.round((c(p.fee) * v) / p.total);
  for (const v of [30, 40]) {
    pix.returnedPix(p.id, "Voltou uma parte", v); const n = ver(), agora = casa();
    assert.deepEqual([n.situacao, n.voltou, c(n.total), c(n.fee)], ["pago", v, c(p.total) - c(v), c(p.fee) - taxa(v)]);
    assert.equal(c(agora.conta.saiu.pix), c(antes.conta.saiu.pix) - c(v)); assert.equal(c(agora.caixa.pessoas.confirmado), c(antes.caixa.pessoas.confirmado) + c(v) + taxa(v)); assert.equal(c(agora.ganho.antecipacoes.taxa), c(antes.ganho.antecipacoes.taxa) - taxa(v));
    assert.equal(waiting(agora.filas), waiting(antes.filas)); assert.match(flagsOf(n)[0][0], /^Voltaram R\$/); batem();
  }
  assert.equal(casa().acoes[0].detalhe.centavos, 1000, "o registro diz o que voltou desta vez");
  assert.throws(() => pix.returnedPix(p.id, "Voltou uma parte", p.total + 0.01), codigo("valor")); pix.returnedPix(p.id, "Nada voltou", 0); assert.equal(c(ver().total), c(p.total)); assert.equal(c(casa().caixa.naoESeu), c(antes.caixa.naoESeu));
  pix.returnedPix(p.id, "Voltou uma parte", 30); pix.returnedPix(p.id, "Conta encerrada"); const f = ver(); assert.deepEqual([f.situacao, f.voltou, c(f.total), f.fee], ["falhou", 0, c(p.total), p.fee]); batem();
});
test("campo da parte: lê o valor como se escreve aqui, e não passa do Pix nem repete o que já está", () => {
  assert.deepEqual(["30", "30,5", "1.234,56", "30.50", "", "abc", "-3", "1,234"].map(reais), [30, 30.5, 1234.56, null, null, null, null, null]);
  const p = { total: 70, voltou: 30 }; assert.deepEqual(["40", "30", "100", "100,01"].map((v) => !partError(p, v)), [true, false, false, false]); assert(partError({ total: 100, voltou: 0 }, "0"));
});
test("foto, verificação e valor retido vêm em cada Pix, e pela conta: nome igual não mistura pessoas", () => {
  volume("muitos"); const todos = pix.pixNow(), { itens } = casa();
  for (const p of todos) { assert.equal(p.emVerificacao, itens.alertas.some((x) => x.conta === p.conta)); assert.equal(p.retido, itens.retidos.find((x) => x.conta === p.conta)?.valor || 0); assert.equal(typeof p.foto, "string"); }
  assert(todos.some((p) => p.foto) && todos.some((p) => !p.foto) && todos.some((p) => p.emVerificacao) && todos.some((p) => p.retido));
});
