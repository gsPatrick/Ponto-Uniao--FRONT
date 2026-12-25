/**
 * O primeiro quadro, antes de o JavaScript chegar: nenhum dado de exemplo à vista e nenhuma peça fora do lugar.
 * 25/12/2026: o menu recolhido aparecia largo e com o nome do exemplo, e "do nada" se ajeitava.
 */
import { defeitos } from "../apoio/defeitos.js";
import { abrirTela, expect, guardar, naEquipe, parada, test } from "../apoio/tela.js";

const TELAS = {
  autonomo: ["", "/missoes", "/ganhos", "/perfil", "/configuracoes"], empresa: ["", "/missoes", "/nova", "/faturas", "/conta", "/configuracoes"], equipe: ["", "/dinheiro", "/cadastros", "/regras"],
};
/** Nada disto é da pessoa que está usando: são os nomes dos dados de exemplo. */
const EXEMPLO = /Marina|Alves|Mercado Modelo|Padaria Exemplo|Sônia|Prates|Rui Tavares|R\$ ?\d/;
const DADOS = { ajustes: { apelido: "Nina", nome: "Nina Rocha" }, "ajustes.empresa": { nome: "Loja da Nina" } };
const ESCOLHAS = {
  "sem nada salvo, celular": [390, {}], "texto maior e escuro, celular": [390, { texto: "maior", tema: "tarde" }],
  "menu aberto": [1470, { menu: "aberto" }], "menu recolhido, texto maior e escuro": [1470, { menu: "recolhido", texto: "maior", tema: "tarde" }], "menu escondido": [1470, { menu: "escondido" }],
};
const visivel = () => {
  const linhas = [], anda = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n; (n = anda.nextNode());) {
    const p = n.parentElement, r = p.getBoundingClientRect();
    if (n.data.trim() && !p.closest("script,style,noscript,.sr-only") && r.width > 2 && r.height > 2 && p.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) linhas.push(n.data.trim());
  }
  return linhas.join("\n");
};
/** As peças fixas da tela: onde estão no primeiro quadro é onde ficam. */
const pecas = () => Object.fromEntries(["#menu", "main", "header"].map((s) => [s, document.querySelector(s)]).filter(([, e]) => e?.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })).map(([s, e]) => { const r = e.getBoundingClientRect(); return [s, [Math.round(r.left), Math.round(r.width)]]; }));

for (const [area, telas] of Object.entries(TELAS)) for (const [nome, [largura, prefs]] of Object.entries(ESCOLHAS)) {
  if (area === "equipe" && (prefs.menu || prefs.tema)) continue; // o painel não tem essas escolhas
  for (const c of telas) test(`/${area}${c} nasce pronta: ${nome}`, async ({ page }) => {
    const tela = `/${area}${c}`;
    await page.setViewportSize({ width: largura, height: largura < 800 ? 844 : 900 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    if (area === "equipe") await naEquipe(page);
    await guardar(page, { local: { ...DADOS, ...prefs } });
    const barrar = (r) => r.abort();
    await page.route(/_next\/static\/chunks\//, barrar);
    await page.goto(tela, { waitUntil: "load" });
    await parada(page);
    const antes = await page.evaluate(pecas);
    expect(await page.evaluate(visivel), "dado de exemplo antes de carregar").not.toMatch(EXEMPLO);
    expect(await page.evaluate(defeitos)).toEqual([]);
    await page.unroute(/_next\/static\/chunks\//, barrar);
    await abrirTela(page, tela);
    const depois = await page.evaluate(pecas);
    for (const p of Object.keys(antes)) expect(antes[p], `${p} mudou de lugar`).toEqual(depois[p] ?? antes[p]);
  });
}
