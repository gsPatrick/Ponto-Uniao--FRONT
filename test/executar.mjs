/** npm test: os testes sem navegador. Pasta como argumento roda só ela. Pulado, ou pasta vazia, é falha. */
import { spawnSync } from "node:child_process";
import { globSync } from "node:fs";
import { fileURLToPath } from "node:url";

const cwd = fileURLToPath(new URL("../", import.meta.url));
const pastas = process.argv.slice(2).length ? process.argv.slice(2) : ["unidade", "regressao", "contrato"];
const arquivos = pastas.flatMap((p) => globSync(`test/${p}/**/*.test.{js,mjs}`, { cwd }));
// Arquivo com nome fora do combinado seria ignorado sem ninguém notar.
const perdidos = globSync("test/**/*.{js,mjs}", { cwd }).filter((f) => !/^test\/(apoio\/|navegador\.mjs$|ligado\.mjs$|executar\.mjs$|provar\.mjs$|regressao\/provas\.mjs$|playwright\.config\.mjs$)/.test(f) && !/\.(test\.m?js|spec\.js)$/.test(f));
if (perdidos.length) { console.error(`✖ Não é teste nem ajudante: ${perdidos.join(", ")}. Use .test.js (sem navegador) ou .spec.js (tela).`); process.exit(1); }
if (!arquivos.length) { console.error(`Nenhum teste em ${pastas.join(", ")}.`); process.exit(1); }
const { status, stdout, stderr } = spawnSync(process.execPath, ["--import", "./test/apoio/atalho.mjs", "--test", "--test-reporter=spec", ...arquivos], { cwd, encoding: "utf8", maxBuffer: 1e8 });
process.stdout.write(stdout); process.stderr.write(stderr);
const parados = [...stdout.matchAll(/^ℹ (skipped|todo|cancelled) (\d+)/gm)].reduce((t, [, , n]) => t + Number(n), 0);
console.log(`${arquivos.length} arquivos.`);
if (parados) console.error(`✖ ${parados} testes pulados, pendentes ou cancelados.`);
process.exit(status || (parados ? 1 : 0));
