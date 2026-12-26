/** Suporte, pedidos sobre os dados, avisos e conta bloqueada com o que a equipe trocou no painel. Zero, comum e extremo, nas duas áreas. */
import { defeitos } from "../apoio/defeitos.js";
import { fotografar } from "../apoio/fotos.js";
import { abrir, comTema, expect, guardar, largura, parada, simular, test } from "../apoio/tela.js";
import { comVolume, QUEBRADO, texto, VOLUMES } from "../apoio/volumes.js";

const LARGURAS = [320, 390, 768, 1024, 1470, 2560], AREAS = ["autonomo", "empresa"];
const nomes = (n, letras) => Array.from({ length: n }, (_, i) => `${i + 1} ${texto(letras - 3)}`);
const canais = (...c) => ({ canais: c, obrigatorio: false });
/** Zero: o mínimo que o painel aceita. Extremo: muitos itens, no tamanho máximo do nome. */
const PAINEL = {
  zero: {
    suporte: { assuntos: { autonomo: { suporte: ["Dúvida"], problema: ["Problema"] }, empresa: { suporte: ["Dúvida"], problema: ["Problema"] } } }, lgpd: { pedidos: [{ id: "acesso", name: "Ver os dados" }] }, limites: { prazoDosDados: 1 },
    avisos: { autonomo: { canais: ["sino"], escolhas: { perto: canais(), lembrete: canais() } }, empresa: { canais: ["sino"], escolhas: { vagas: canais(), chegadas: canais() } } },
  },
  comum: {},
  extremo: {
    suporte: { assuntos: Object.fromEntries(AREAS.map((a) => [a, { suporte: nomes(20, 60), problema: nomes(20, 60) }])), situacoes: { enviado: "Recebido e esperando a equipe" } },
    lgpd: { pedidos: nomes(20, 80).map((name, i) => ({ id: `p${i}`, name, tile: texto(160), icon: "doc" })) }, limites: { prazoDosDados: 15 }, bloqueio: { equipe: `${texto(200)} {motivo} ${texto(80)}` },
  },
};
async function conferir(page, nome) {
  await parada(page); expect.soft(await page.locator("body").innerText(), nome).not.toMatch(QUEBRADO);
  const antes = page.viewportSize(), ruins = {};
  for (const w of LARGURAS) { await largura(page, w); const achados = await page.evaluate(defeitos); if (achados.length) ruins[w] = achados; }
  await fotografar(page, `ajuda ${nome}`); await largura(page, antes.width);
  expect.soft(ruins, nome).toEqual({});
}
for (const area of AREAS) for (const volume of VOLUMES) test(`${area}: avisos, suporte e pedido sobre os dados, ${volume}`, async ({ page }) => {
  await comTema(page, "claro"); await comVolume(page, area, volume); await guardar(page, { local: { "ponto.config": PAINEL[volume] } });
  await abrir(page, `/${area}/configuracoes?topico=avisos`); await expect(page.getByText("WhatsApp")).toHaveCount(0);
  await expect(page.getByText("Os de segurança, dinheiro e dados pessoais aparecem sempre.")).toBeVisible();
  for (const nome of ["E-mail", "Avisos neste aparelho", area === "autonomo" ? "Missões perto de você" : "Chegadas"]) await expect(page.getByRole("main").getByText(nome, { exact: true })).toHaveCount(volume === "zero" ? 0 : 1);
  await conferir(page, `${area} avisos ${volume}`);
  await abrir(page, `/${area}/configuracoes?topico=ajuda`); await page.getByRole("button", { name: /Falar com o suporte|Novo pedido|Escrever/ }).first().click();
  const folha = page.getByRole("dialog"), assuntos = folha.getByRole("group", { name: "Assunto" }).getByRole("button");
  await expect(assuntos).toHaveCount({ zero: 1, comum: 4, extremo: 20 }[volume]); await conferir(page, `${area} suporte ${volume}`);
  const assunto = await assuntos.first().innerText(); await assuntos.first().click(); await folha.getByRole("textbox").fill("Preciso de ajuda com isto."); await folha.getByRole("button", { name: "Enviar", exact: true }).click();
  await expect(folha).toHaveCount(0);
  if (volume === "comum") { // o assunto sai da lista, e o pedido feito continua com o nome dele
    await guardar(page, { local: { "ponto.config": PAINEL.zero } }); await abrir(page, `/${area}/configuracoes?topico=ajuda`); await expect(page.getByRole("button", { name: new RegExp(`^${assunto}`) }).first()).toBeVisible();
  }
  await guardar(page, { local: { "ponto.config": PAINEL[volume] } }); await abrir(page, `/${area}/documentos?aba=lgpd`); await conferir(page, `${area} lgpd ${volume}`);
  await page.getByRole("button", { name: "Fazer um pedido" }).first().click(); await expect(folha.getByRole("group", { name: "Tipo de pedido" }).getByRole("button")).toHaveCount({ zero: 1, comum: 6, extremo: 20 }[volume]); await conferir(page, `${area} pedido ${volume}`);
});
test("pedido sobre os dados guarda o nome e o prazo do dia em que foi feito", async ({ page }) => {
  await comTema(page, "claro"); await abrir(page, "/autonomo/documentos?aba=lgpd"); await page.getByRole("button", { name: "Fazer um pedido" }).first().click();
  await page.getByRole("button", { name: "Levar para outro serviço" }).last().click(); await page.getByRole("button", { name: "Registrar pedido" }).click(); await expect(page.getByRole("dialog")).toHaveCount(0);
  const linha = page.getByRole("listitem").filter({ hasText: /Pedido \d+/ }).filter({ hasText: "Levar para outro serviço" }), prazo = (await linha.innerText()).match(/Resposta até .*/)[0];
  await guardar(page, { local: { "ponto.config": PAINEL.zero } }); await abrir(page, "/autonomo/documentos?aba=lgpd"); await expect(linha).toContainText(prazo);
});
for (const volume of ["comum", "extremo"]) test(`empresa bloqueada pela equipe, texto do painel, ${volume}`, async ({ page }) => {
  await comTema(page, "claro"); await guardar(page, { local: { "ponto.config": PAINEL[volume] } }); await abrir(page, "/empresa/faturas"); await simular(page, "empresa", /^Bloqueada pela equipe/);
  await abrir(page, "/empresa/nova");
  // 25/12/2026: a tela mostrava só "Motivo: ...", e o texto da equipe não aparecia.
  await expect(page.getByRole("main")).toContainText(volume === "comum" ? "Para voltar a publicar, fale com o suporte." : texto(200)); await conferir(page, `empresa bloqueada ${volume}`);
});
