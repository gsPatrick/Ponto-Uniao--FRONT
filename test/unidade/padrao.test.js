/** O padrão dos testes, cobrado por teste: Maturacao/15-padrao-de-testes.md. */
import assert from "node:assert/strict";
import { globSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { test } from "node:test";

const cwd = fileURLToPath(new URL("../../", import.meta.url));
const linhas = globSync("test/**/*.{test.js,test.mjs,spec.js}", { cwd }).filter((f) => !f.endsWith("padrao.test.js")).map((f) => [f, readFileSync(cwd + f, "utf8").split("\n")]);
const achar = (regra) => linhas.flatMap(([f, ls]) => ls.flatMap((l, i) => (regra(l) ? [`${f}:${i + 1}`] : [])));

test("nenhum teste isolado, pulado ou pendente", () => {
  assert.deepEqual(achar((l) => /\b(test|it|describe)\.(only|skip|todo|fixme|fail)\(/.test(l) || /\{ *(only|skip|todo): *true/.test(l)), []);
});
test("nenhuma espera por tempo fixo na tela", () => {
  assert.deepEqual(achar((l) => /waitForTimeout\(|networkidle/.test(l)), []);
});
