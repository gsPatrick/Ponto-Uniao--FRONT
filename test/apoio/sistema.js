/** O que os testes da página Sistema repetem: abrir um tópico, salvar e medir a folha. */
import { abrir, expect, noAdmin } from "./tela.js";

export const TECNICO = /undefined|NaN|\[object|[A-Z]{2,}_[A-Z]|\{[a-z_]+\}|\[\[/;
export const topico = async (page, id) => { await noAdmin(page); await abrir(page, `/admin/sistema?topico=${id}`); await expect(page.locator("main section, main [class*=empty]").first()).toBeVisible(); };
export const salvar = async (page, motivo = "Ajuste do negócio", senha) => {
  await page.getByRole("button", { name: "Conferir", exact: true }).click(); const folha = page.getByRole("dialog"); await folha.getByRole("button", { name: motivo }).click();
  if (senha) await folha.getByLabel("Sua senha").fill(senha); await folha.getByRole("button", { name: "Salvar", exact: true }).click(); await expect(page.getByRole("dialog")).toHaveCount(0); await expect(page.getByRole("region", { name: "Mudanças para salvar" })).toHaveCount(0);
};
export const naFolha = (page) => expect.poll(() => page.evaluate(() => { const d = document.querySelector("dialog[open]"); return d.scrollWidth - d.clientWidth; })).toBeLessThanOrEqual(0);
/** Marca a página: se ela recarregar sozinha, a marca some. */
export const marcar = (page) => page.evaluate(() => { window.mesmaPagina = true; });
/** Roda o passo; se falhar, o erro conta se a página recarregou e o que estava aberto. */
export async function porque(page, passo) {
  try { await passo(); } catch (e) {
    const visto = await page.evaluate(() => ({ recarregou: !window.mesmaPagina, endereco: location.pathname + location.search, largura: innerWidth, folhas: [...document.querySelectorAll("dialog")].map((d) => ({ nome: d.getAttribute("aria-label"), aberta: d.open, botoes: [...d.querySelectorAll("button")].map((b) => b.innerText.trim() || b.getAttribute("aria-label")) })) }));
    throw new Error(`${e.message}\nO que havia na tela: ${JSON.stringify(visto)}`);
  }
}
