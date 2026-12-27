/** 27/12/2026: no celular, "Verificação" caía para a segunda linha das abas, e os 7 filtros de Autônomos ocupavam quatro linhas. */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const ler = (f) => readFileSync(f, "utf8");
test("abas do assunto e filtros do admin ficam em uma linha que rola, no celular", () => {
  for (const [f, classe] of [["components/admin/Kit/Head.module.css", ".pages"], ["components/molecules/Chips/Chips.module.css", ".row"]]) {
    const celular = ler(f).split("@media (max-width: 760px)").pop(); assert.match(celular, new RegExp(`\\${classe} \\{[^}]*flex-wrap: nowrap[^}]*overflow-x: auto`)); assert.match(celular, /flex-shrink: 0/);
  }
  assert.equal(ler("components/admin/Kit/List.js").match(/<Chips row /g).length, 2); assert.match(ler("components/admin/Kit/Head.js"), /ref=\{row\}/);
});
