/** Toda folha e janela que abre com um toque, nos três volumes. O teste toca em cada tipo de botão da tela e mede o que abrir. */
import { defeitos } from "../apoio/defeitos.js";
import { fotografar } from "../apoio/fotos.js";
import { abrirTela, comTema, expect, largura, reagiu, test } from "../apoio/tela.js";
import { comVolume, VOLUMES } from "../apoio/volumes.js";

const LARGURAS = [320, 390, 768, 1470];
const ONDE = {
  autonomo: ["", "/missoes", "/missoes?aba=minhas", "/ganhos", "/ganhos?aba=extrato", "/ganhos?aba=gastos", "/perfil", "/perfil?aba=reputacao", "/perfil?aba=cursos", "/perfil?aba=agenda", "/camiseta", "/comunidade", "/documentos", "/documentos?aba=lgpd", "/regras", "/configuracoes?topico=ajuda", "/configuracoes?topico=seguranca", "/configuracoes?topico=privacidade"],
  empresa: ["", "/missoes", "/missoes?aba=conferir", "/missoes?aba=encerradas", "/nova", "/faturas?aba=saldo", "/faturas?aba=gastos", "/conta", "/conta?aba=unidades", "/conta?aba=gestores", "/conta?aba=pessoas", "/documentos", "/documentos?aba=lgpd", "/regras", "/configuracoes?topico=ajuda", "/configuracoes?topico=seguranca", "/configuracoes?topico=privacidade"],
};
/** Um botão de cada tipo: a mesma folha aberta por 300 linhas iguais não precisa de 300 toques. */
const tipos = (page) => page.evaluate(() => {
  const vistos = new Set(), lista = [];
  [...document.querySelectorAll("main button, header button")].forEach((b, i) => {
    const r = b.getBoundingClientRect(); if (r.width < 3 || r.height < 3 || b.disabled || ["switch", "tab", "radio"].includes(b.getAttribute("role"))) return;
    const nome = (b.getAttribute("aria-label") || b.innerText).trim().replace(/\s+/g, " "), tipo = `${b.className}|${nome.split(/[,\d]/)[0].split(" ").slice(0, 2).join(" ")}`;
    if (vistos.has(tipo) || lista.filter((x) => x.classe === b.className).length > 5) return;
    vistos.add(tipo); lista.push({ classe: b.className, ordem: i, nome: nome.slice(0, 60) });
  });
  return lista;
});
const marcar = (page, ordem) => page.evaluate((n) => { [...document.querySelectorAll("main button, header button")][n]?.setAttribute("data-toque", "sim"); }, ordem);

for (const area of ["autonomo", "empresa"]) for (const volume of VOLUMES) for (const parte of ONDE[area]) {
  test(`/${area}${parte}, ${volume}: as folhas cabem em todas as larguras`, async ({ page }) => {
    test.setTimeout(300_000);
    await comTema(page, "claro"); await comVolume(page, area, volume);
    const tela = `/${area}${parte}`; await abrirTela(page, tela);
    const guardado = await page.evaluate(() => ({ ...localStorage })), ruins = {}, abertas = new Set();
    for (const { ordem, nome } of await tipos(page)) {
      await marcar(page, ordem);
      const botao = page.locator("[data-toque=sim]"); if (!(await botao.count())) continue;
      await botao.click({ timeout: 5_000 }).catch(() => {}); // coberto por outra coisa ou fora de uso: não abre folha
      await reagiu(page);
      const folha = page.getByRole("dialog");
      if (await folha.count()) {
        const titulo = (await folha.first().locator("h1,h2").first().innerText().catch(() => nome)).slice(0, 40);
        if (!abertas.has(titulo)) {
          abertas.add(titulo);
          for (const w of LARGURAS) { await largura(page, w); const achados = await page.evaluate(defeitos); if (achados.length) ruins[`${titulo} ${w}`] = achados; }
          await fotografar(page, `${tela} ${volume} folha ${titulo}`);
          await page.setViewportSize({ width: 390, height: 844 });
        }
      }
      // Volta ao começo: o toque pode ter mudado dado, aba ou tela.
      await page.evaluate((g) => { localStorage.clear(); Object.entries(g).forEach(([k, v]) => localStorage.setItem(k, v)); }, guardado);
      await abrirTela(page, tela);
    }
    expect(ruins).toEqual({});
  });
}
