/**
 * Erro: na demonstração, "outra pessoa já decidiu" vem com 409 e a tela oferece "Ver como ficou". A API responde 422,
 * e a folha ficaria sem saída nenhuma. Toda recusa de situação que mudou precisa levar a ver como ficou.
 */
import assert from "node:assert/strict";
import { test } from "node:test";
import { explain } from "@/lib/problems";

const MUDOU = ["ja-decidido", "ja-esta", "situacao", "encerrada", "sem-pedido", "turma-cancelada", "turma-passou"];
test("recusa porque a situação mudou: a tela oferece ver como ficou, com a frase da API", () => {
  for (const code of MUDOU) assert.deepEqual((({ next, text, title }) => ({ next, text, title }))(explain({ code, status: 422, message: "Já mudou." })), { next: "atualizar", text: "Já mudou.", title: "A situação mudou" }, code);
});
test("versão trocada por outra pessoa e recusa que a pessoa corrige ali mesmo não mandam recarregar à toa", () => {
  assert.equal(explain({ code: "regra-mudou", status: 409, message: "x" }).next, "atualizar");
  for (const code of ["senha-incorreta", "chave-de-outro", "turma-concluida", "ultimo-dono", "nada-mudou"]) assert.equal(explain({ code, status: 422, message: "x" }).next, null, code);
});
