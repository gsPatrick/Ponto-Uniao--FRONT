/** Cadastro e convite: erros de 25/12/2026, da frente A (Maturacao/paridade/a-regressao.md). */
import { abrir, cabe, expect, guardar, test } from "../apoio/tela.js";

const EMPRESA = { status: "dados", max: 9, email: "loja@exemplo.com", cnpj: "12.ABC.345/01DE-35", razao: "Mercado Modelo Ltda.", nome: "Mercado Modelo", segmento: "mercado", telefone: "(11) 3000-0000", respNome: "Sônia Prates", respCelular: "(11) 90000-0000" };
const cadastro = (page, dados, extra = {}) => guardar(page, { sessao: { "ponto.cadastro.empresa": { ...EMPRESA, ...dados }, ...extra } });

// Em 1470 px o nome do arquivo ficava com 30 px, uma sílaba por linha.
for (const largura of [320, 768, 1100, 1470, 2560]) test(`o nome do arquivo a trocar cabe inteiro em ${largura} px`, async ({ page }) => {
  await page.setViewportSize({ width: largura, height: 900 });
  await cadastro(page, { status: "corrigir", corrigir: ["contrato", "responsavel"] });
  await abrir(page, "/cadastro/empresa");
  const nome = page.getByText("Outro contrato social", { exact: true }).filter({ visible: true }).first();
  await expect(nome).toBeVisible();
  // Uma linha por palavra, no pior caso: nenhuma quebra no meio.
  const partidas = () => nome.evaluate((el) => { const t = document.createTreeWalker(el, NodeFilter.SHOW_TEXT).nextNode(), r = document.createRange(); return [...t.data.matchAll(/\S+/g)].filter((m) => { r.setStart(t, m.index); r.setEnd(t, m.index + m[0].length); return new Set([...r.getClientRects()].map((x) => Math.round(x.top))).size > 1; }).map((m) => m[0]); });
  await expect.poll(partidas).toEqual([]); // a abertura anima o texto
  await expect.poll(async () => (await nome.boundingBox()).width).toBeGreaterThan(120);
  await cabe(page);
});
// O erro da revisão aparecia depois de "Sair da conta", longe do botão tocado.
test("quando a revisão falha, o aviso aparece antes de Sair da conta", async ({ page }) => {
  await cadastro(page, { status: "recusado", motivo: "Não conseguimos confirmar os dados." }, { "ponto.problema": "servidor" });
  await abrir(page, "/cadastro/empresa");
  await page.getByRole("button", { name: "Pedir revisão" }).click();
  const aviso = page.getByRole("alert").filter({ hasText: /Algo deu errado|Tente de novo/ }).first();
  await expect(aviso).toBeVisible();
  expect((await aviso.boundingBox()).y).toBeLessThan((await page.getByRole("button", { name: "Sair da conta" }).boundingBox()).y);
});
// Sem motivo escrito, a tela inventava "O contrato social ficou cortado".
test("correção sem motivo escrito pede para ver o que mudou, sem inventar", async ({ page }) => {
  await cadastro(page, { status: "corrigir", corrigir: ["responsavel"], motivo: "" });
  await abrir(page, "/cadastro/empresa");
  await expect(page.getByText("Veja o que precisa mudar e envie de novo.").first()).toBeVisible();
  await expect(page.getByText(/ficou cortado/)).toHaveCount(0);
});
// Quando outra pessoa já tinha mandado o cadastro, a tela dizia "em análise" e não havia saída.
test("documento enviado depois que o cadastro mudou oferece ver como ficou", async ({ page }) => {
  await cadastro(page, { status: "documentos" }, { "ponto.problema": "mudou" });
  await abrir(page, "/cadastro/empresa");
  await page.getByLabel("Contrato social", { exact: true }).setInputFiles({ name: "contrato.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.4 exemplo") });
  await expect(page.getByRole("button", { name: "Ver como ficou" }).first()).toBeVisible();
});
// O aviso do convite saía mais estreito que os campos e colado no botão.
test("erro ao aceitar o convite tem a largura dos campos e folga até o botão", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await guardar(page, { local: { "ajustes.empresa": { gestores: [{ id: "g1", nome: "Sônia Prates", email: "sonia@exemplo.com", papel: "dono", unidade: "" }, { id: "g5", nome: "", email: "novo@exemplo.com", papel: "gerente", unidade: "Vila Nova", convite: true }] } }, sessao: { "ponto.problema": "servidor" } });
  await abrir(page, "/convite?g=g5");
  await page.getByLabel("Seu nome").fill("Bruno Lima"); await page.getByLabel("Crie uma senha").fill("senha-de-teste");
  const botao = page.getByRole("button", { name: "Aceitar e entrar" });
  await botao.click();
  const aviso = page.getByRole("alert").filter({ hasText: /Tentar de novo/ });
  await expect(aviso).toBeVisible();
  const medida = async () => { const [a, b] = await Promise.all([aviso, botao].map((l) => l.boundingBox())); return { largura: Math.abs(a.width - b.width) <= 2, folga: Math.max(b.y - a.y - a.height, a.y - b.y - b.height) >= 12 }; };
  await expect.poll(medida).toEqual({ largura: true, folga: true });
});
