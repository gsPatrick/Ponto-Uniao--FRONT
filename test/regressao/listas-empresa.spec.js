/** 25/12/2026. Listas, documentos e partes que a equipe muda no painel, nas telas da empresa: some das escolhas, continua no que já foi feito. */
import { defeitos } from "../apoio/defeitos.js";
import { abrir, comTema, expect, guardar, largura, parada, publicarRegras, test } from "../apoio/tela.js";

const LONGO = "Autorização da prefeitura para funcionar aos domingos e feriados"; // perto do máximo do painel
const doc = (id, name, more = {}) => ({ id, name, hint: "", text: "", tipo: name, ligado: true, exigido: false, ...more });
const RESP = doc("responsavel", "Documento do responsável", { exigido: true, hint: "RG ou CNH de quem assina pela empresa." });
const config = (v) => ({ "ponto.config": { versao: "2", ...v } });
const EMPRESA = { status: "dados", max: 9, email: "loja@exemplo.com", cnpj: "12.ABC.345/01DE-35", razao: "Mercado Modelo Ltda.", nome: "Mercado Modelo", segmento: "mercado", telefone: "(11) 3000-0000", respNome: "Sônia Prates", respCelular: "(11) 90000-0000", vinculo: "socio" };
const cadastro = (page, dados, v) => guardar(page, { sessao: { "ponto.cadastro.empresa": { ...EMPRESA, ...dados } }, local: v ? config(v) : {} });
const limpa = async (page) => { await parada(page); expect(await page.evaluate(defeitos)).toEqual([]); };
const LARGURAS = [320, 390, 768, 1024, 1470, 2560];

test("cadastro com os valores iniciais pede o de sempre", async ({ page }) => {
  await cadastro(page, { vinculo: "procurador" }); await abrir(page, "/cadastro/empresa?etapa=documentos");
  for (const t of ["Ou estatuto, ou certificado MEI. PDF ou foto.", "Em nome de quem responde pela empresa.", "RG ou CNH de Sônia"]) await expect(page.getByText(t).first()).toBeVisible();
  await limpa(page);
});
test("contrato opcional, procuração opcional e documento novo: o cadastro segue a lista e cabe em toda largura", async ({ page }) => {
  await cadastro(page, { vinculo: "procurador", arquivos: { frente: { em: "2026-12-09" }, verso: { em: "2026-12-09" } } }, { documentos: { empresa: [doc("contrato-social", "Contrato social", { hint: "A última versão registrada." }), RESP, doc("procuracao", "Procuração", { hint: "Se quem usa a conta não for sócio." }), doc("alvara", LONGO, { exigido: true, hint: "Com todas as páginas." })] } });
  await abrir(page, "/cadastro/empresa?etapa=documentos");
  await expect(page.getByText(/^Opcional\. Ou estatuto/)).toBeVisible(); await expect(page.getByText("Opcional. Se quem usa a conta não for sócio.")).toBeVisible();
  await page.getByRole("button", { name: "Continuar" }).click(); await expect(page.getByText("Falta este documento.")).toHaveCount(1); // só o exigido
  for (const w of LARGURAS) { await largura(page, w); await limpa(page); }
  await page.getByLabel(LONGO).setInputFiles({ name: "alvara.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.4 exemplo") });
  await expect(page.getByText("Falta este documento.")).toHaveCount(0); await expect(page.getByText(/^Enviando/)).toHaveCount(0);
  await page.getByRole("button", { name: "Continuar" }).click(); await expect(page).toHaveURL(/etapa=unidade/);
});
test("a equipe pede de novo um documento criado no painel: a tela abre com o nome dele", async ({ page }) => {
  await cadastro(page, { status: "corrigir", corrigir: ["doc:alvara"], motivo: "Veio cortado.", decididoEm: "2026-12-09T10:00:00.000Z" }, { documentos: { empresa: [RESP, doc("alvara", "Alvará", { hint: "Da prefeitura." })] } });
  await abrir(page, "/cadastro/empresa"); await expect(page.getByText("Alvará", { exact: true }).first()).toBeVisible(); await limpa(page);
});
test("tipo de negócio desligado some do cadastro", async ({ page }) => {
  await cadastro(page, { segmento: "" }, { opcoes: { segmentos: [["mercado", "Mercado"], ["pet", "Loja de animais"]] }, desligados: { segmentos: [["padaria", "Padaria"]] } });
  await abrir(page, "/cadastro/empresa?etapa=empresa");
  await expect(page.getByRole("group", { name: "Tipo de negócio" }).getByRole("button")).toHaveText(["Mercado", "Loja de animais"]); await limpa(page);
});
test("Conta: quem era padaria continua padaria, mesmo desligada", async ({ page }) => {
  await guardar(page, { local: { ...config({ opcoes: { segmentos: [["mercado", "Mercado"]] }, desligados: { segmentos: [["padaria", "Padaria"]] } }), "ajustes.empresa": { segmento: "padaria" } } });
  await abrir(page, "/empresa/conta"); const campo = page.locator("select").filter({ hasText: "Padaria" }).first();
  await expect(campo).toHaveValue("padaria"); await expect(campo.locator("option")).toHaveText(["Mercado", "Padaria"]); await limpa(page);
});
test("Documentos: o desligado já enviado fica, o desligado nunca enviado some, o novo aparece", async ({ page }) => {
  await guardar(page, { local: config({ documentos: { empresa: [doc("contrato-social", "Contrato", { ligado: false }), RESP, doc("antigo", "Licença antiga", { ligado: false }), doc("alvara", LONGO)] } }) });
  await abrir(page, "/empresa/documentos"); const lista = page.locator("section").filter({ has: page.getByRole("heading", { name: "Enviados pela empresa" }) }).last();
  for (const t of ["Cartão do CNPJ", "Contrato", "Documento do responsável", LONGO]) await expect(lista.getByText(t, { exact: true })).toBeVisible();
  await expect(lista.getByText("Licença antiga")).toHaveCount(0);
  for (const w of LARGURAS) { await largura(page, w); await limpa(page); }
});
test("publicar: benefício e cursos desligados somem, sem deixar buraco", async ({ page }) => {
  await guardar(page, { local: { ...config({ opcoes: { oferece: [["armario", "Armário"], ["cafe", "Café"]] }, desligados: { oferece: [["lanche", "Lanche"]] } }) } });
  await abrir(page, "/empresa/nova"); await publicarRegras(page, { COURSES: false }); await page.reload(); await expect(page.getByRole("group", { name: "Benefícios" }).getByRole("button")).toHaveText(["Armário", "Café"]);
  await expect(page.getByText("Cursos feitos no aplicativo")).toHaveCount(0);
  for (const w of LARGURAS) { await largura(page, w); await limpa(page); }
});
for (const tema of ["claro", "escuro"]) test(`Gastos e o papel cabem em toda largura, no ${tema}`, async ({ page }) => {
  await comTema(page, tema); await guardar(page, { local: config({ empresa: { razao: "Ponto Teste Ltda.", nomeDaTaxa: "Taxa de serviço da plataforma por missão" } }) });
  await abrir(page, "/empresa/faturas?aba=gastos"); for (const w of LARGURAS) { await largura(page, w); await limpa(page); }
  await abrir(page, "/empresa/documentos"); await page.getByRole("button", { name: /Gastos de/ }).filter({ visible: true }).first().click();
  await expect(page.getByRole("dialog")).toBeVisible(); for (const w of LARGURAS) { await largura(page, w); await limpa(page); }
});
test("o papel e a planilha baixam pelo navegador", async ({ page }) => {
  await abrir(page, "/empresa/documentos"); await page.getByRole("button", { name: /Gastos de/ }).filter({ visible: true }).first().click();
  const folha = page.getByRole("dialog"); await expect(folha).toBeVisible();
  const [csv] = await Promise.all([page.waitForEvent("download"), folha.getByRole("button", { name: "Baixar planilha" }).click()]); expect(csv.suggestedFilename()).toBe("ponto-uniao-gastos.csv");
  const { readFileSync } = await import("node:fs"), texto = readFileSync(await csv.path(), "utf8"); expect(texto.startsWith("\ufeff")).toBe(true); expect(texto).toContain("Taxa do Ponto União"); expect(texto.split("\r\n").length).toBeGreaterThan(2);
  const [papel] = await Promise.all([page.waitForEvent("download"), folha.getByRole("button", { name: /^Baixar(?! planilha)/ }).first().click()]); expect(readFileSync(await papel.path()).length).toBeGreaterThan(2000);
});
test("Regras: o nome da taxa trocado no painel aparece na mudança", async ({ page }) => {
  await guardar(page, { local: { ...config({ empresa: { nomeDaTaxa: "Taxa de serviço" } }) } });
  await abrir(page, "/empresa/regras"); await publicarRegras(page, { COMPANY_FEE: 12, COURSES: false }); await page.reload(); const mudancas = page.getByRole("region", { name: "Mudanças nas regras" });
  await expect(mudancas.getByText("Taxa de serviço")).toBeVisible(); await expect(page.getByText("Taxa do Ponto União")).toHaveCount(0); await limpa(page);
  await page.getByRole("searchbox").fill("requisitos"); await expect(page.getByText(/pedir curso/)).toHaveCount(0);
});
