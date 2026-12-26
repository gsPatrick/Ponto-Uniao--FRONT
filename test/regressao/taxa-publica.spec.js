/**
 * 25/12/2026: o site, as dúvidas e o cadastro diziam a porcentagem que a empresa paga, e quem trabalha também lê essas telas.
 * Causa: os textos públicos usavam o número da regra. Uma conta de exemplo com o valor da pessoa e o total entrega o mesmo número.
 */
import { abrir, abrirTela, expect, guardar, publicarRegras, reagiu, test } from "../apoio/tela.js";
import { RASCUNHOS, TELAS } from "../apoio/telas-do-site.js";

const NOVA = 13.37;
/** O HTML sem estilo, desenho e código do Next: 10% também é medida de CSS, e curva de ícone tem número de todo tipo. As opções de quanto guardar dos ganhos (`reserva`) vão na configuração e não são a taxa. */
const limpo = (html) => html.replace(/\\*"reserva\\*":\[\[.*?\]\]/g, "").replace(/<style[\s\S]*?<\/style>|<svg[\s\S]*?<\/svg>| style="[^"]*"/g, "");
/** O que a pessoa lê, mais o que só o leitor de tela e o buscador leem. */
const tudo = async (page) => limpo(await page.content());
const semTaxa = async (page, onde) => { await reagiu(page); expect(await tudo(page), onde).not.toMatch(/(?<!\d)13[.,]37|(?<!\d)10\s?%|Taxa de \d/); };

for (const tela of TELAS.site) test(`${tela}: nem o HTML entregue nem a tela dizem a taxa da empresa`, async ({ page }) => {
  const entregue = await (await page.request.get(tela)).text();
  expect(limpo(entregue)).not.toMatch(/(?<!\d)10\s?%|COMPANY_FEE|Taxa de \d/);
  await abrirTela(page, tela); await publicarRegras(page, { COMPANY_FEE: NOVA }); await semTaxa(page, tela);
});
test("site, parte da empresa: dúvidas e simulação avisam que a taxa aparece antes de publicar, sem número nem total", async ({ page }) => {
  await abrir(page, "/"); await publicarRegras(page, { COMPANY_FEE: NOVA });
  const duvidas = page.locator("#duvidas");
  await duvidas.getByText("Sou empresa", { exact: true }).click();
  await expect(duvidas).toContainText("Você vê a taxa antes de publicar."); await semTaxa(page, "dúvidas da empresa");
  const simula = page.getByRole("group", { name: "Exemplo de publicação" });
  await expect(simula).toContainText("Você vê antes de publicar"); await expect(simula).toContainText(/R\$\s*320,00/);
  await expect(simula).not.toContainText(/Total|R\$\s*(42,78|362,78)/);
});
test("cadastro da empresa, etapa do pagamento: sem porcentagem nem conta de exemplo", async ({ page }) => {
  await guardar(page, { sessao: { "ponto.cadastro.empresa": { ...RASCUNHOS["/cadastro/empresa"]["ponto.cadastro.empresa"], max: 9 } } });
  await abrir(page, "/cadastro/empresa?etapa=cobranca"); await publicarRegras(page, { COMPANY_FEE: NOVA });
  await expect(page.locator("body")).toContainText("Você vê a taxa antes de publicar."); await semTaxa(page, "cobrança");
  await expect(page.locator("body")).not.toContainText(/R\$\s*(80,00|90,70)/);
});
