/** 27/12/2026: a empresa já encerrada continuava em "Querem encerrar" e no alto da lista: a etiqueta dizia 2 e o menu dizia 1. E o Pix sem missão ligada dizia "0 missões". */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { byName, KINDS, leaving } from "@/lib/admin/accounts";

const foi = { nome: "Alfa", area: "empresa", situacao: "encerrada", saidaPedidaEm: "2026-12-01T12:00:00Z" }, quer = { nome: "Zeta", area: "empresa", situacao: "ativa", saidaPedidaEm: "2026-12-20T12:00:00Z" }, fica = { nome: "Beta", area: "empresa", situacao: "ativa", saidaPedidaEm: null };
test("quem já foi encerrado não conta como quem quer encerrar", () => {
  assert.deepEqual([foi, quer, fica].filter(leaving), [quer]);
  for (const [area, id] of [["empresa", "encerrar"], ["autonomo", "sair"]]) assert.deepEqual([foi, quer, fica].filter(KINDS[area].find(([k]) => k === id)[2]), [quer]);
});
test("no alto da lista só quem ainda espera", () => assert.deepEqual([foi, fica, quer].sort(byName).map((c) => c.nome), ["Zeta", "Alfa", "Beta"]));
test("Pix sem missão ligada não diz 0 missões", () => assert.match(readFileSync("components/admin/AdminPix/AdminPix.js", "utf8"), /p\.missoes \? /));
