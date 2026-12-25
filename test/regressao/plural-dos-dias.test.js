/** 25/12/2026: a Reputação dizia "1 dias na primeira falta". Número que vem de regra precisa concordar. */
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const raiz = fileURLToPath(new URL("../../components/", import.meta.url));
test("nenhuma tela escreve o número de uma regra seguido de \"dias\" fixo", () => {
  const erros = readdirSync(raiz, { recursive: true }).filter((f) => f.endsWith(".js"))
    .flatMap((f) => readFileSync(raiz + f, "utf8").split("\n").flatMap((l, i) => (/>[^<]*\{[A-Z][A-Z_]+(\[\d\])?\} dias/.test(l) ? [`${f}:${i + 1}`] : [])));
  assert.deepEqual(erros, []);
});
