/**
 * Refaz as imagens que aparecem ao instalar o aplicativo (public/telas, citadas em public/*.webmanifest).
 *   node scripts/telas-do-aplicativo.mjs [pasta]     sem pasta, troca as de public/telas
 * Fotografa uma cópia congelada do código, com dados de exemplo e relógio parado: a hora e alguém editando não mudam o resultado (só o código de entrada é sorteado).
 * As imagens são públicas: se uma tela mostrar palavra que não pode, para e não troca nenhuma. Depois de rodar, abra cada uma e olhe.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";
import { abrirRodada, conferirEspaco } from "../test/apoio/rodada.mjs";
import { subirSite } from "../test/apoio/site-parado.mjs";

const raiz = fileURLToPath(new URL("../", import.meta.url)), destino = resolve(process.argv[2] ?? join(raiz, "public/telas"));
const AGORA = "2026-12-09T11:05:00-03:00"; // quarta-feira comum
const CELULAR = { viewport: { width: 400, height: 800 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }, COMPUTADOR = { viewport: { width: 1600, height: 1000 }, deviceScaleFactor: 1 };
const TELAS = [
  ["autonomo-1", "/autonomo", CELULAR], ["autonomo-2", "/autonomo/missoes", CELULAR], ["autonomo-3", "/autonomo/ganhos", CELULAR],
  ["autonomo-largo-1", "/autonomo", COMPUTADOR], ["autonomo-largo-2", "/autonomo/missoes", COMPUTADOR],
  ["empresa-1", "/empresa", CELULAR], ["empresa-2", "/empresa/missoes", CELULAR], ["empresa-3", "/empresa/nova", CELULAR],
  ["empresa-largo-1", "/empresa", COMPUTADOR], ["empresa-largo-2", "/empresa/missoes", COMPUTADOR],
];
/** O autônomo também vê estas imagens: nem a taxa da empresa, nem dois valores que entreguem a conta. */
const PRECO = /R\$/, SEM_PRECO = "/empresa/missoes"; // total, lugares e valor da hora, juntos, dizem a porcentagem
const PROIBIDO = /\bvagas?\b|\bfaturas?\b|(?<!operador de )\bcaixa\b|\bvida\b|\btaxa\b|(?<!adicional de \d*)\d\s?%|demonstração/gi;

conferirEspaco();
const rodada = abrirRodada(), fotos = [], erros = [];
let site, navegador;
try {
  site = await subirSite(raiz, rodada.pasta);
  navegador = await chromium.launch({ channel: "chrome" });
  for (const [nome, caminho, aparelho] of TELAS) {
    const contexto = await navegador.newContext({ ...aparelho, locale: "pt-BR", timezoneId: "America/Sao_Paulo", colorScheme: "light", reducedMotion: "reduce" }), page = await contexto.newPage();
    page.on("pageerror", (e) => erros.push(`${nome}: ${e.message}`));
    await page.clock.install({ time: new Date(AGORA) });
    await page.goto(`${site.endereco}${caminho}`, { waitUntil: "load" });
    await page.locator("h1").filter({ visible: true }).first().waitFor({ timeout: 60_000 });
    await page.clock.runFor(4000);
    // O convite de avisos toma o alto da tela; some como para quem já respondeu.
    const depois = page.getByRole("button", { name: "Agora não" });
    if (await depois.count()) { await depois.click(); await page.clock.runFor(2000); }
    // O atalho que só existe na demonstração e o botão do Next não fazem parte do aplicativo.
    await page.evaluate(() => { document.querySelector("nextjs-portal")?.remove(); for (const el of document.querySelectorAll("button, a")) if (/^Demonstração/.test(el.textContent.trim())) el.style.display = "none"; });
    if (caminho === SEM_PRECO) await page.evaluate(() => {
      const t = document.createTreeWalker(document.querySelector("main"), NodeFilter.SHOW_TEXT), nos = []; while (t.nextNode()) nos.push(t.currentNode);
      for (const n of nos.filter((x) => x.data.includes("R$"))) {
        const el = n.parentElement;
        if (/ Até R\$/.test(el.textContent)) el.textContent = el.textContent.replace(/ Até R\$.*$/, "");
        else if (el.closest("li")?.querySelector("small")) el.closest("li").style.display = "none";
        else if (/lugares? ocupados?$/.test(el.parentElement.parentElement.textContent)) el.parentElement.parentElement.parentElement.style.display = "none"; // o bloco do valor, com o desenho
        else el.style.display = "none";
      }
    });
    await page.addStyleTag({ content: "::-webkit-scrollbar { display: none }" });
    await page.evaluate(() => document.fonts.ready.then(() => {}));
    if (await page.locator("dialog[open]").count()) erros.push(`${nome}: há uma folha aberta por cima`);
    // Só o que cabe na foto.
    const lido = await page.evaluate(() => { const t = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT), r = document.createRange(), out = []; while (t.nextNode()) { const n = t.currentNode; if (!n.data.trim() || !n.parentElement.checkVisibility({ opacityProperty: true })) continue; r.selectNode(n); const b = r.getBoundingClientRect(); if (b.width > 1 && b.bottom > 0 && b.top < innerHeight && b.right > 0 && b.left < innerWidth) out.push(n.data.trim()); } return out; });
    for (const texto of lido) if (texto.match(PROIBIDO) || (caminho === SEM_PRECO && PRECO.test(texto))) erros.push(`${nome}: "${texto.slice(0, 90)}"`);
    fotos.push([nome, await page.screenshot({ animations: "disabled" })]);
    await contexto.close();
  }
} finally { await navegador?.close(); await site?.fechar(); rodada.fechar(); }
if (process.argv[2] || !erros.length) { mkdirSync(destino, { recursive: true }); for (const [nome, foto] of fotos) writeFileSync(join(destino, `${nome}.png`), foto); }
for (const [nome, foto] of fotos) console.log(`${nome}.png  ${foto.readUInt32BE(16)}x${foto.readUInt32BE(20)}  ${Math.round(foto.length / 1024)} KB`);
if (erros.length) { console.error(`\nNão pode ir para o ar:\n${erros.join("\n")}`); process.exitCode = 1; } else console.log(`Prontas em ${destino}`);
