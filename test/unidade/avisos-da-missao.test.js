/** O que toda missão avisa sozinha, e a suspensão que trava a antecipação. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { ligarAparelho } from "../apoio/aparelho.js";

ligarAparelho();
const { remindersOf } = await import("@/lib/perks");
const ids = (perks) => remindersOf({ role: "caixa", perks }).map(([id]) => id);

test("sem benefício, avisa tudo; o que a loja oferece tira o aviso contrário", () => {
  assert.deepEqual(ids([]), ["comida", "transporte", "camiseta", "epi"]);
  assert.deepEqual(ids(["refeicao"]), ["transporte", "camiseta", "epi"]);
  assert.deepEqual(ids(["transporte", "refeicao"]), ["camiseta", "epi"]);
  assert.deepEqual(ids(["lanche"]), ["comida", "transporte", "camiseta", "epi"], "lanche não é refeição");
  assert.deepEqual(ids(undefined).length, 4);
});
