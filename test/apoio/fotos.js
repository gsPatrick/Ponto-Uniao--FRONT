/** Fotos para olhar, e não para comparar: FOTOS=/pasta node test/navegador.mjs --congelar visual/volumes.spec.js. Sem FOTOS, não faz nada. */
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { largura, parada, reagiu } from "./tela.js";

const PASTA = process.env.FOTOS || "";
const limpo = (s) => s.normalize("NFD").replace(/[^\w]+/g, "-").replace(/^-|-$/g, "").slice(0, 90) || "inicio";
/** A tela em 390 e 1470, clara e escura. Lista longa: só o começo, porque o resto se repete. */
export async function fotografar(page, nome, { temas = ["claro", "escuro"], altura = 2532, prepara } = {}) {
  if (!PASTA) return;
  mkdirSync(PASTA, { recursive: true });
  const antes = await page.locator("html").getAttribute("data-theme");
  for (const w of [390, 1470]) {
    await largura(page, w);
    await prepara?.();
    for (const tema of temas) {
      await page.evaluate((t) => { if (t) document.documentElement.dataset.theme = t; }, antes && (tema === "escuro" ? "tarde" : "encontro"));
      await reagiu(page); await parada(page); // no meio da troca, a cor é a do outro tema
      const aberta = await page.getByRole("dialog").count(), alto = await page.evaluate(() => document.documentElement.scrollHeight);
      await page.screenshot({ animations: "disabled", path: join(PASTA, `${limpo(nome)}__${w}-${tema}.png`), ...(!aberta && { fullPage: true, clip: { x: 0, y: 0, width: w, height: Math.min(alto, altura) } }) });
    }
  }
  if (antes) await page.evaluate((t) => { document.documentElement.dataset.theme = t; }, antes);
}
