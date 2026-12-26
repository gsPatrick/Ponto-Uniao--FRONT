/** Achados de 25/12/2026 com dados extremos: função chamada sem importar só aparecia em conta com muitas missões. */
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { test } from "node:test";
import { ligarAparelho } from "../apoio/aparelho.js";
import { parar } from "../apoio/relogio.js";

parar(); ligarAparelho();
const { count } = await import("@/lib/missions");
const { score } = await import("@/lib/worker");
const { demoMany } = await import("@/services/many");
const { getSnapshot } = await import("@/services/missions");

test("milhar sai com ponto, e uma missão fica no singular", () => { assert.equal(count(99999), "99.999 missões"); assert.equal(count(1), "1 missão"); });
test("a pontuação de quem tem milhares de missões não quebra a tela", () => {
  demoMany(true); const { parts } = score(getSnapshot()); demoMany(false);
  assert.match(parts.find((p) => p.id === "feitas").text, /^[\d.]+ missões$/);
});
test("quem usa count() importa ou define count", () => {
  const raiz = new URL("../../", import.meta.url), ruins = [];
  for (const pasta of ["components", "lib", "services", "hooks", "app"]) for (const nome of readdirSync(new URL(`${pasta}/`, raiz), { recursive: true }).filter((n) => n.endsWith(".js") && statSync(new URL(`${pasta}/${n}`, raiz)).isFile())) {
    const texto = readFileSync(new URL(`${pasta}/${nome}`, raiz), "utf8").replace(/\/\*[\s\S]*?\*\/|\/\/.*/g, "");
    if (/(^|[^.\w])count\(/.test(texto) && !/import[^;]*\bcount\b[^;]*from|(const|let|function)\s+count\b|[({,]\s*count\s*[,})=]/.test(texto)) ruins.push(`${pasta}/${nome}`);
  }
  assert.deepEqual(ruins, []);
});
test("turma de exemplo escreve a função como o resto do aplicativo", async () => {
  const { classesNow, demoClasses } = await import("@/services/classes");
  const { ROLES } = await import("@/lib/missions");
  const puro = (t) => t.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
  const nomes = ["muitas", "minhas"].flatMap((caso) => { demoClasses(caso); return classesNow().map((t) => t.name); });
  demoClasses("");
  assert.ok(nomes.length > 10);
  for (const nome of nomes) { const funcao = ROLES.find((r) => puro(r.name) === puro(nome)); if (funcao) assert.equal(nome, funcao.name); }
});
