/**
 * 29/12/2026, dois avisos do cliente: quem pegasse o celular destravado entrava direto na conta,
 * e várias telas mandavam pedir a camiseta sem dizer o valor nem o prazo.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { beforeEach, test } from "node:test";
import { ligarAparelho } from "../apoio/aparelho.js";

ligarAparelho();
const L = await import("@/lib/lock");
const { shirtTerms } = await import("@/lib/shirt");
const { closeSession } = await import("@/lib/apps");
const A = "autonomo", MIN = 60_000, ler = (f) => readFileSync(f, "utf8");
beforeEach(() => { localStorage.clear(); sessionStorage.clear(); L.opened(A); });

test("sem código, abre direto; com código, pede ao abrir de novo", async () => {
  assert.equal(L.mustAsk(A, { fresh: true }), false);
  assert.equal(await L.setCode(A, "2580", "0"), true);
  assert.equal(L.mustAsk(A), false, "acabou de criar: está dentro");
  sessionStorage.clear(); // fechou o aplicativo
  assert.equal(L.mustAsk(A, { fresh: true }), true);
  assert.doesNotMatch(localStorage.getItem("ponto.codigo.autonomo"), /2580/, "o código nunca fica escrito");
});
test("voltar para a tela pede conforme a escolha; trocar de página e anexar arquivo não pedem", async () => {
  await L.setCode(A, "2580", "0"); const t = Date.now();
  L.left(A, t); assert.equal(L.mustAsk(A, { now: t + 500 }), true); assert.equal(L.mustAsk(A, { fresh: true, now: t + 2000 }), false); assert.equal(L.mustAsk(A, { fresh: true, now: t + MIN }), true);
  L.pickingFile(t); assert.equal(L.mustAsk(A, { now: t + MIN }), false); assert.equal(L.mustAsk(A, { now: t + 6 * MIN }), true);
  L.opened(A); L.setWait(A, "5"); L.left(A, t); assert.equal(L.mustAsk(A, { now: t + 4 * MIN }), false); assert.equal(L.mustAsk(A, { now: t + 5 * MIN }), true);
  assert.equal(L.mustAsk(A, { now: t - MIN }), true, "atrasar o relógio não abre");
});
test("trancado, sair e recarregar não abre", async () => {
  await L.setCode(A, "2580", "0"); L.shut(A); L.left(A);
  assert.equal(L.mustAsk(A, { fresh: true }), true);
});
test("cinco erros fecham até para o código certo; acertar antes zera a conta", async () => {
  await L.setCode(A, "2580");
  assert.equal(await L.checkCode(A, "1111"), false); assert.equal(L.triesLeft(A), 4);
  assert.equal(await L.checkCode(A, "2580"), true); assert.equal(L.triesLeft(A), 5);
  for (let i = 0; i < 5; i++) await L.checkCode(A, "1111");
  assert.equal(await L.checkCode(A, "2580"), false);
});
test("sair da conta apaga o código e o convite, e uma área não mexe na outra", async () => {
  await L.setCode(A, "2580"); await L.setCode("empresa", "1397"); L.askLater(A);
  closeSession(A);
  assert.equal(L.hasCode(A), false); assert.equal(L.askedLater(A), false); assert.equal(await L.checkCode("empresa", "1397"), true);
});
test("sem código, o primeiro acesso convida antes do guia; quem disse agora não só vê de novo ao entrar outra vez", async () => {
  assert.equal(L.wantsCode(A), true); L.askLater(A); assert.equal(L.wantsCode(A), false);
  closeSession(A); assert.equal(L.wantsCode(A), true); await L.setCode(A, "2580"); assert.equal(L.wantsCode(A), false);
  const casca = ler("components/app/AppShell/AppShell.js");
  assert.match(casca, /noCode && <LockInvite/); assert.match(casca, /<Guide [^\n]*ok=\{!noCode && /);
});
test("código fácil é recusado", () => { for (const c of ["0000", "1234", "9876"]) assert.equal(L.isWeak(c), true); for (const c of ["2580", "1212"]) assert.equal(L.isWeak(c), false); });
test("nada da conta aparece antes do código", () => {
  const casca = ler("components/app/AppShell/AppShell.js");
  assert.match(casca, /const ready = demo && !blocked && entered/); assert.match(casca, /<Lock area=\{area\} onOpen=\{unlock\}/);
});

test("a frase da camiseta segue a regra: valor, entrega e prazo", () => {
  const frase = (v) => shirtTerms(v).replace(/\u00a0/g, " ");
  assert.equal(frase({ SHIRT_PRICE: 49.99, SHIRT_DELIVERY: 0, SHIRT_DAYS_FROM: 10, SHIRT_DAYS_TO: 15 }), "Ela custa R$ 49,99, por Pix. Prazo: 10 a 15 dias depois do Pix confirmado.");
  assert.equal(frase({ SHIRT_PRICE: 30, SHIRT_DELIVERY: 12.5, SHIRT_DAYS_FROM: 5, SHIRT_DAYS_TO: 5 }), "Ela custa R$ 30,00, por Pix, mais R$ 12,50 para receber em casa. Prazo: 5 dias depois do Pix confirmado.");
  assert.equal(frase({ SHIRT_PRICE: 0, SHIRT_DAYS_FROM: 10, SHIRT_DAYS_TO: 15 }), "Ela é de graça. Prazo: 10 a 15 dias depois do pedido.");
});
test("toda tela que manda pedir a camiseta diz o valor e o prazo", () => {
  for (const f of ["worker/WorkerShirt/WorkerShirt", "worker/WorkerNow/WorkerNow", "worker/MissionDetail/MissionDetail", "worker/WorkerHome/Cards", "app/Guide/Setup"]) assert.match(ler(`components/${f}.js`), /shirtTerms\(/, f);
});
