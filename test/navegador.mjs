/**
 * Testes de tela: node test/navegador.mjs telas/ visual/ [opções do Playwright]
 * Não começa com menos de 4 GB livres. No fim, na falha ou no Ctrl+C, apaga os perfis e as capturas desta rodada.
 *   --manter   deixa as capturas da falha em node_modules/.cache/testes, para investigar
 *   --congelar abre um site só da rodada, de uma cópia do código, para ninguém editar no meio. Use na bateria oficial
 */
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { subirSite } from "./apoio/site-parado.mjs";
import { ANOTADO } from "./apoio/navegador-pronto.mjs";
import { abrirRodada, conferirEspaco } from "./apoio/rodada.mjs";

const cwd = fileURLToPath(new URL("../", import.meta.url)), args = process.argv.slice(2), manter = args.includes("--manter"), congelar = args.includes("--congelar");
try { conferirEspaco(); } catch (e) { console.error(e.message); process.exit(1); }
const rodada = abrirRodada(), capturas = manter ? join(cwd, "node_modules/.cache/testes", `rodada-${process.pid}`) : join(rodada.pasta, "capturas");
mkdirSync(capturas, { recursive: true });
let site = null;
if (congelar) try { site = await subirSite(cwd, rodada.pasta); } catch (e) { console.error(e.message); rodada.fechar(); process.exit(1); }
const filho = spawn(process.execPath, ["node_modules/@playwright/test/cli.js", "test", "-c", "test/playwright.config.mjs", ...args.filter((a) => !["--manter", "--congelar"].includes(a))], { cwd, stdio: "inherit", env: { ...process.env, ...rodada.env, TESTE_CAPTURAS: capturas, ...(site && { SITE_URL: site.endereco }) } });
// O Ctrl+C também chega ao Playwright, que fecha o navegador antes de sair. Aqui só esperamos por ele.
let parou = false;
process.on("SIGINT", () => { parou = true; }).on("SIGTERM", () => { parou = true; filho.kill("SIGTERM"); });
filho.on("close", async (codigo) => {
  await site?.fechar();
  const travou = join(rodada.pasta, ANOTADO);
  if (existsSync(travou)) console.log(`\nO navegador travou ao abrir e foi trocado. Nenhum teste foi repetido:\n${readFileSync(travou, "utf8")}`);
  // O Playwright apaga os perfis sozinho. Se sobrar algum, a rodada apaga e avisa.
  const sobras = rodada.fechar({ esperados: ["capturas", "copia", "playwright-transform-cache", "playwright-artifacts", "node-compile-cache", ANOTADO] });
  if (sobras.length) console.error(`Os testes deixaram para trás: ${sobras.slice(0, 10).join(", ")}`);
  if (manter && !codigo) rmSync(capturas, { recursive: true, force: true }); else if (manter) console.log(`Capturas: ${capturas}`);
  process.exit(parou ? 130 : codigo ?? 1);
});
