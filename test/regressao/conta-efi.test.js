/** 27/12/2026: a API já conferia a conta Efí, passava o saldo antigo e separava a comissão, e o painel não tinha tela para nada disso. */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { balanceOf, heldText, passRows, problemLink, problemText, problemValue, shareWait, shareWeek, waitText } from "@/lib/admin/efi";

const ler = (f) => readFileSync(f, "utf8"), x = { naConta: 1000, devido: 700, emVoo: 0, reserva: 50, falta: 0 };
const soma = (rows) => Math.round(rows.slice(0, -1).reduce((n, [, v, s]) => n + (s === "−" ? -v : v), 0) * 100) / 100;
test("a conta mostrada fecha, sobrando, faltando ou com a reserva incompleta", () => {
  const sobra = balanceOf(x); assert.equal(sobra.ok, true); assert.deepEqual(sobra.rows.at(-1), ["Sobra", 250]); assert.equal(soma(sobra.rows), 250);
  const pouca = balanceOf({ ...x, naConta: 720 }); assert.equal(pouca.ok, true); assert.deepEqual(pouca.rows.at(-1), ["Falta para a reserva", 30]); assert.equal(soma(pouca.rows), -30);
  const falta = balanceOf({ ...x, naConta: 500, emVoo: 80, falta: 120 }); assert.equal(falta.ok, false); assert.match(falta.title, /120/); assert.equal(soma(falta.rows), 120);
});
test("a conta do saldo antigo fecha faltando ou sobrando", () => {
  for (const c of [{ total: 3200, livreNaConta: 2204.1, falta: 995.9 }, { total: 3200, livreNaConta: 5204.1, falta: 0 }]) { const r = passRows(c); assert.equal(soma(r), r.at(-1)[1]); }
});
test("a comissão só é oferecida quando pode sair", () => {
  const c = { falta: 0, devolucoes: 0, sobra: 10 }; assert.equal(shareWait(c), "");
  for (const x of [{ falta: 1 }, { devolucoes: 1 }, { sobra: 0 }]) assert.match(shareWait({ ...c, ...x }), /^Espera/);
});
test("dinheiro bloqueado aparece na conta e em uma frase, e resposta sem o campo não quebra", () => {
  const b = balanceOf({ ...x, bloqueado: { total: 100, contestacao: 100, judicial: 0 } }); assert.equal(soma(b.rows), 150); assert.deepEqual(b.rows[1], ["Bloqueado pela Efí", 100, "−"]);
  const muito = balanceOf({ ...x, bloqueado: { total: 900, contestacao: 0, judicial: 900 } }); assert.equal(soma(muito.rows), -muito.rows.at(-1)[1]);
  assert.match(heldText({ bloqueado: { total: 30, contestacao: 10, judicial: 20 } }), /contestou.*Justiça/); assert.equal(heldText({}), ""); assert.equal(heldText(undefined), "");
});
test("todo tipo de aviso que a API anota tem frase, e o que não se conhece também", () => {
  for (const t of ["devolucao-maior", "pix-devolvido", "pix-sem-chave", "pix-valor", "pix-em-dobro", "pix-contraditorio", "sem-dono", "devolucao-sem-dono", "recarga-devolvida", "fatura-em-dobro", "fatura-a-mais", "recarga-de-encerrada", "valor-diferente"]) assert.notEqual(problemText(t)[0], problemText("novo")[0], t);
  for (const m of ["fila", "limite", "recusa", "chave", "equipe", "saldo", "acesso"]) assert.notEqual(waitText(m)[0], "Esperando", m);
  assert.equal(problemValue({ centavos: 15000 }), 150); assert.equal(problemValue(undefined), undefined); assert.equal(problemLink({ tipo: "x" }), "");
});
test("cada ação da página tem o seu pedido, e conta incompleta é recusada em vez de virar zero", async () => {
  const servico = ler("services/admin/efi.js"), acoes = ler("services/live/acoes/admin-efi.js"), nomes = [...servico.matchAll(/link\("(\w+)"/g)].map((m) => m[1]);
  assert.equal(nomes.length, 7); for (const n of nomes) assert.match(acoes, new RegExp(`^  ${n}: \\{ (send|run):`, "m"), n);
  const { default: A } = await import("@/services/live/acoes/admin-efi");
  assert.throws(() => A.checkEfi.back({ naConta: 10 })); assert.throws(() => A.oldBalance.back(null)); assert.deepEqual(A.askShare.back(null), { feita: false, porque: "" });
});
/** "Tentar agora" na demonstração sumia também com o Pix de chave trocada, que só a equipe libera. */
test("tentar de novo não tira da fila o Pix de chave trocada", () => assert.doesNotMatch(ler("services/admin/efi.js"), /esperam: stopped \?/));
/** Registrar uma devolução punha outra pessoa no lugar, e passar o saldo antigo fazia a conta crescer. */
test("na demonstração, a devolução registrada sai da lista e passar o saldo não cria dinheiro", () => {
  const f = ler("services/admin/efi.js"); assert.match(f, /era === "pago"\)\.slice\(/); assert.doesNotMatch(f, /m\[0\] \+/);
});
test("a comissão pedida hoje diz esta semana, e não Semana de Hoje", () => { assert.equal(shareWeek("Hoje"), "Esta semana"); assert.equal(shareWeek("Dom, 20/12"), "Semana de Dom, 20/12"); assert.equal(shareWeek(""), ""); });
