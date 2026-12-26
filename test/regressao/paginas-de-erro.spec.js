/** Página que não existe e tela que falhou. 25/12/2026: no tema claro o botão de contorno sumia no painel, e "Pedir ajuda" da empresa levava à área do autônomo e, no celular, a barra de baixo cobria os botões. */
import AxeBuilder from "@axe-core/playwright";
import { defeitos } from "../apoio/defeitos.js";
import { fotografar } from "../apoio/fotos.js";
import { abrir, comTema, conferirTema, cru, expect, largura, parada, test } from "../apoio/tela.js";

/** Contraste do contorno (ou do fundo, em botão cheio) com o painel. O axe só mede o texto. */
const contorno = (botao) => botao.evaluate((el) => {
  const rgb = (c) => c.match(/[\d.]+/g).slice(0, 4).map(Number), luz = (c) => rgb(c).slice(0, 3).map((v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4)).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
  const cheio = (e) => rgb(getComputedStyle(e).backgroundColor)[3] !== 0;
  let painel = el.parentElement; while (!cheio(painel)) painel = painel.parentElement;
  const cor = cheio(el) ? getComputedStyle(el).backgroundColor : getComputedStyle(el).boxShadow.match(/rgba?\([^)]+\)/)[0], [a, b] = [luz(cor), luz(getComputedStyle(painel).backgroundColor)].sort((x, y) => y - x);
  return (a + 0.05) / (b + 0.05);
});
/** Botões legíveis e nada cortado, do celular pequeno à tela grande. */
async function conferir(page, titulo, botoes, foto, tema) {
  await expect(page.getByRole("heading", { level: 1, name: titulo })).toBeVisible();
  for (const w of [320, 390, 1470]) {
    await largura(page, w); await parada(page);
    for (const b of botoes) { await expect(b).toBeVisible(); expect(await contorno(b), `${w} px: o contorno se separa do painel`).toBeGreaterThanOrEqual(3); }
    expect(await page.evaluate(defeitos), `${w} px`).toEqual([]);
    const contraste = await new AxeBuilder({ page }).withRules(["color-contrast"]).analyze();
    expect(contraste.violations.flatMap((v) => v.nodes.map((n) => n.html.slice(0, 120))), `${w} px, contraste`).toEqual([]);
  }
  await fotografar(page, foto, { temas: [tema] });
}
/** Faz o limite de erro mais próximo do título agir como se a tela tivesse falhado. O que aparece é a página de erro de verdade. */
const derrubar = (page) => page.locator("h1,h2").filter({ visible: true }).first().evaluate((el) => {
  let no = el[Object.keys(el).find((k) => k.startsWith("__reactFiber$"))];
  while (no && !(no.stateNode?.setState && no.stateNode.props?.errorComponent)) no = no.return;
  if (!no) throw new Error("Nenhum limite de erro em volta da tela.");
  no.stateNode.setState({ error: new Error("falha forçada pelo teste") });
});
for (const tema of ["claro", "escuro"]) {
  // cru: o navegador escreve no console a resposta 404 do endereço que não existe.
  cru(`endereço que não existe, ${tema}: os dois botões aparecem e se leem`, async ({ page }) => {
    await comTema(page, tema); await abrir(page, "/autonomo/endereco-que-nao-existe");
    await conferir(page, "Esse lugar não existe.", ["Voltar ao início", "Abrir minha área"].map((name) => page.getByRole("link", { name, exact: true }).first()), `nao existe ${tema}`, tema);
  });
  for (const [area, caminho, segundo, destino] of [["autonomo", "/autonomo/missoes", "Pedir ajuda", "/autonomo/configuracoes?topico=ajuda"], ["empresa", "/empresa/missoes", "Pedir ajuda", "/empresa/configuracoes?topico=ajuda"], ["fora", "/entrar", "Voltar ao início", "/"]])
    test(`tela que falhou, ${area}, ${tema}: o segundo botão leva ao lugar certo, e tentar de novo traz a tela`, async ({ page }) => {
      await comTema(page, tema); await abrir(page, caminho); if (area !== "fora") await conferirTema(page, tema);
      const titulo = await page.locator("h1").filter({ visible: true }).first().innerText();
      await derrubar(page);
      const tentar = page.getByRole("button", { name: "Tentar de novo" }), outro = page.getByRole("link", { name: segundo, exact: true });
      await conferir(page, "Algo saiu do lugar.", [tentar, outro], `falhou ${area} ${tema}`, tema);
      await expect(outro).toHaveAttribute("href", destino);
      if (area !== "fora") {
        await page.setViewportSize({ width: 390, height: 844 }); await parada(page); await page.evaluate(() => scrollTo(0, 0));
        const barra = await page.getByRole("navigation").filter({ visible: true }).first().boundingBox();
        for (const b of [tentar, outro]) { const c = await b.boundingBox(); expect(c.y + c.height, "a barra de baixo cobre o botão").toBeLessThanOrEqual(barra.y); }
      }
      await tentar.click(); await expect(page.locator("h1").filter({ visible: true }).first()).toHaveText(titulo, { useInnerText: true });
    });
}
