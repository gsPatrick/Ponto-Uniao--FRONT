/** 27/12/2026: cada visita a Contas enchia o Registro com "Você abriu a lista de contas excluídas". A etiqueta só conta; a lista é lida quando alguém toca nela. */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { ligarAparelho } from "../apoio/aparelho.js";

ligarAparelho();
const { excluidasNow, excluidasTotal } = await import("@/services/admin/acessos");
const ler = (f) => readFileSync(f, "utf8");
test("a etiqueta diz o mesmo número da lista", () => assert.equal(excluidasTotal(), excluidasNow().length));
test("com a API, contar usa contar=sim, e a tela só lê a lista na etiqueta Excluídos", () => {
  assert.match(ler("services/live/acoes/admin-pessoas.js"), /GONE_COUNT = resource\(`\$\{E\}\/registros-de-acesso\?contar=sim`/);
  const tela = ler("components/admin/AdminPeople/AdminAccounts.js"); assert.match(tela, /useAdmin\(gone && !shop \? excluidasNow : semExcluidas\)/); assert.equal(tela.match(/useAdmin\(excluidasNow\)/), null);
});
