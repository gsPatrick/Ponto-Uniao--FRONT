/** 29/12/2026: a folha do check-in usava useRules sem importar, e a tela inteira caía ao tocar em "Fazer check-in". Sem isto, só abrindo a folha se descobre. */
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

const arquivos = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((d) => (d.isDirectory() ? arquivos(join(dir, d.name)) : d.name.endsWith(".js") ? [join(dir, d.name)] : []));
/** Sem comentários nem textos: só o código. */
const codigo = (s) => s.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:"'`\\])\/\/.*$/gm, "$1").replace(/"(?:\\.|[^"\\\n])*"/g, '""');
/** Todo hook e todo componente usados foram importados ou nasceram no próprio arquivo. */
export function faltando(s) {
  const c = codigo(s), usados = new Set([...[...c.matchAll(/(?<![.\w])(use[A-Z]\w*)\(/g)].map((m) => m[1]), ...[...c.matchAll(/(?<![\w)\]])<([A-Z]\w*)(?=[\s/>])/g)].map((m) => m[1])]);
  const nasceu = (n) => new RegExp(`(?:import|function|const|let|class)\\b[^;=]*?\\b${n}\\b|[{,(:]\\s*${n}\\b\\s*(?:[,}=)]|$)`, "m").test(c);
  return [...usados].filter((n) => !nasceu(n));
}
test("nenhuma tela usa hook ou componente que não importou", () => {
  assert.deepEqual(faltando("const x = () => useRules().values;"), ["useRules"]); assert.deepEqual(faltando("import { useRules } from \"a\"; const x = () => <Sheet a={useRules()} />;"), ["Sheet"]);
  const ruins = ["components", "app", "hooks"].flatMap((d) => arquivos(d)).flatMap((f) => faltando(readFileSync(f, "utf8")).map((n) => `${f}: ${n}`));
  assert.deepEqual(ruins, []);
});
