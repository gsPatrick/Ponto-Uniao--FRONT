/** 26/12/2026: a recusa que outra pessoa provocou oferece “Ver como ficou”, e a que é só esperar deixa tentar de novo. Antes, o admin ficava sem saída. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { explain } from "../../lib/problems.js";

const erro = (code, status) => Object.assign(new Error("Texto da API."), { code, status });
test("outra pessoa já decidiu: a tela oferece ver como ficou, também no 422", () => {
  for (const c of ["ja-decidido", "ja-respondida", "etapa", "ja-esta", "situacao"]) for (const s of [409, 422]) { const r = explain(erro(c, s)); assert.equal(r.next, "atualizar", `${c} ${s}`); assert.equal(r.title, "A situação mudou"); assert.equal(r.text, "Texto da API."); }
});
test("dinheiro que ainda não chegou e Pix em andamento: espera e tenta de novo", () => {
  assert.deepEqual([explain(erro("nao-chegou", 409)).title, explain(erro("nao-chegou", 409)).next], ["Ainda não chegou", "tentar"]);
  assert.deepEqual([explain(erro("espere", 409)).title, explain(erro("espere", 409)).next], ["Espere um pouco", "tentar"]);
});
test("erro sem código não mostra texto técnico", () => { assert.doesNotMatch(explain(new TypeError("Cannot read properties of undefined")).text, /undefined|Cannot/); });
