/**
 * Testes de tela: node test/navegador.mjs telas/ visual/ [opções do Playwright]
 * Não começa com menos de 4 GB livres. No fim, na falha ou no Ctrl+C, apaga os perfis e as capturas desta rodada.
 * Rodada sem nenhuma saída por 7 minutos travou: encerra o que ela abriu, avisa e termina com erro, para a fila andar.
 *   --manter   deixa as capturas da falha em node_modules/.cache/testes, para investigar
 *   --congelar abre um site só da rodada, de uma cópia do código, para ninguém editar no meio. Use na bateria oficial
 *   --com-api  o mesmo, com NEXT_PUBLIC_API=sim: para os testes que respondem pela API (apoio/api-de-mentira.js)
 */
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { subirSite } from "./apoio/site-parado.mjs";
import { ANOTADO } from "./apoio/navegador-pronto.mjs";
import { abrirRodada, conferirEspaco } from "./apoio/rodada.mjs";
import { encerrarFilhos, esperarVez, SEM_PROGRESSO, vigiar } from "./apoio/vez.mjs";

const cwd = fileURLToPath(new URL("../", import.meta.url)), args = process.argv.slice(2), manter = args.includes("--manter"), comApi = args.includes("--com-api"), congelar = comApi || args.includes("--congelar");
try { conferirEspaco(); } catch (e) { console.error(e.message); process.exit(1); }
const vez = process.env.TESTE_TEM_A_VEZ ? null : await esperarVez(); // na prova, quem espera é o provar.mjs
const rodada = abrirRodada(), capturas = manter ? join(cwd, "node_modules/.cache/testes", `rodada-${process.pid}`) : join(rodada.pasta, "capturas");
mkdirSync(capturas, { recursive: true });
let site = null, filho = null, travou = false, encerrando;
const vigia = vigiar({ sinal: vez?.sinal, async aoTravar() {
  travou = true;
  console.error(`\nA rodada ficou ${SEM_PROGRESSO / 60} minutos sem progresso e foi encerrada, com o navegador e o site que ela abriu. O resultado não vale.`);
  const sair = () => { rodada.fechar(); process.exit(1); };
  setTimeout(sair, 20_000); // se nem o encerramento andar
  await (encerrando = encerrarFilhos());
  if (!filho) sair();
} });
if (congelar) try { site = await subirSite(cwd, rodada.pasta, { env: { NEXT_PUBLIC_API: comApi ? "sim" : "", API_URL: "" } }); } catch (e) { console.error(e.message); rodada.fechar(); process.exit(1); }
filho = spawn(process.execPath, ["node_modules/@playwright/test/cli.js", "test", "-c", "test/playwright.config.mjs", ...args.filter((a) => !["--manter", "--congelar", "--com-api"].includes(a))], { cwd, stdio: ["inherit", "pipe", "pipe"], env: { ...process.env, ...(process.stdout.isTTY && !process.env.NO_COLOR && { FORCE_COLOR: "1" }), ...rodada.env, TESTE_CAPTURAS: capturas, ...(site && { SITE_URL: site.endereco }) } });
vigia.progresso();
filho.stdout.on("data", (t) => { vigia.progresso(); process.stdout.write(t); }); filho.stderr.on("data", (t) => { vigia.progresso(); process.stderr.write(t); });
// O Ctrl+C também chega ao Playwright, que fecha o navegador antes de sair. Aqui só esperamos por ele.
let parou = false;
process.on("SIGINT", () => { parou = true; }).on("SIGTERM", () => { parou = true; filho.kill("SIGTERM"); });
filho.on("close", async (codigo) => {
  await encerrando; // sair antes deixaria aberto o Chrome que não obedeceu
  await site?.fechar();
  const trocado = join(rodada.pasta, ANOTADO);
  if (existsSync(trocado)) console.log(`\nO navegador travou ao abrir e foi trocado. Nenhum teste foi repetido:\n${readFileSync(trocado, "utf8")}`);
  // O Playwright apaga os perfis sozinho. Se sobrar algum, a rodada apaga e avisa.
  const sobras = rodada.fechar({ esperados: ["capturas", "copia", "playwright-transform-cache", "playwright-artifacts", "node-compile-cache", ANOTADO] });
  if (sobras.length) console.error(`Os testes deixaram para trás: ${sobras.slice(0, 10).join(", ")}`);
  if (manter && !codigo) rmSync(capturas, { recursive: true, force: true }); else if (manter) console.log(`Capturas: ${capturas}`);
  process.exit(travou ? 1 : parou ? 130 : codigo ?? 1);
});
