/** 25/12/2026. Com a empresa sem poder publicar, o Início não avisava e continuava oferecendo Publicar. */
import { defeitos } from "../apoio/defeitos.js";
import { abrir, comTema, expect, guardar, largura, parada, test } from "../apoio/tela.js";
import { comVolume } from "../apoio/volumes.js";

const DOC = { doc: "procuracao", motivo: "A procuração que temos venceu." };
const CASOS = [
  ["encerrando", { encerramentoPedidoEm: "2026-12-09T09:00:00.000Z" }, "A empresa está sendo encerrada", /continuam\. Desistir em Conta/, "/empresa/conta"],
  ["em verificação", { verificacao: true, docPedido: { doc: "contrato-social", motivo: "Fale com o suporte.", ate: "", recusado: true, suporte: true } }, "A conta da empresa está em verificação", /Falar com o suporte/, "ajuda"],
  ["bloqueada", { conta: "bloqueada", contaOrigem: "equipe", contaMotivo: "Dados em conferência" }, "Publicar está bloqueado", /O que já foi publicado continua/, null],
  ["sem procuração", { semProcuracao: { estado: "falta" }, docPedido: DOC, documentos: { procuracao: "falta" } }, "Falta a procuração", /Abrir Documentos/, "/empresa/documentos"],
];
const visiveis = (l) => l.filter({ visible: true });
const oferece = (page) => visiveis(page.locator('main a[href^="/empresa/nova"]'));
const limpa = async (page) => { await parada(page); expect(await page.evaluate(defeitos)).toEqual([]); };
for (const [nome, ajustes, titulo, texto, destino] of CASOS) {
  test(`${nome}: um aviso só, com o caminho, e nenhuma tela oferece Publicar`, async ({ page }) => {
    await guardar(page, { local: { "ajustes.empresa": ajustes } });
    await abrir(page, "/empresa"); const aviso = visiveis(page.getByText(titulo)); await expect(aviso).toHaveCount(1);
    await expect(visiveis(page.getByText(texto)).first()).toBeVisible(); await expect(page.getByText(/^(Falta um documento|Documento não aceito|Envie de novo):/)).toHaveCount(0);
    await expect(oferece(page)).toHaveCount(0); await expect(page.getByText("De quem você precisa?")).toHaveCount(0);
    if (destino) await expect(page.locator(`a[href*="${destino}"]`).filter({ hasText: titulo })).toHaveCount(1);
    for (const w of [320, 390, 768, 1024, 1470, 2560]) { await largura(page, w); await limpa(page); }
    await abrir(page, "/empresa/missoes"); await expect(aviso).toHaveCount(1); await expect(oferece(page)).toHaveCount(0);
    await abrir(page, "/empresa/nova"); await expect(page.getByText("Continua funcionando")).toBeVisible(); await expect(page.getByText("Repetir a última")).toHaveCount(0); await expect(page.getByRole("button", { name: /^Publicar/ })).toHaveCount(0); await limpa(page);
  });
  test(`${nome}, empresa sem missão, no escuro: Missões vazias não oferece Publicar`, async ({ page }) => {
    await comTema(page, "escuro"); await comVolume(page, "empresa", "zero");
    await page.evaluate((a) => { const s = JSON.parse(localStorage.getItem("ajustes.empresa") || "{}"); localStorage.setItem("ajustes.empresa", JSON.stringify({ ...s, ...a })); }, ajustes);
    await abrir(page, "/empresa/missoes"); await expect(page.getByText("Quando der para publicar de novo")).toBeVisible(); await expect(oferece(page)).toHaveCount(0); await limpa(page);
    await abrir(page, "/empresa"); await expect(oferece(page)).toHaveCount(0); await limpa(page);
  });
}
for (const [nome, ajustes, titulo] of CASOS) test(`${nome}, muitos dados, no escuro: um aviso, nada de Publicar, e tudo cabe`, async ({ page }) => {
  await comTema(page, "escuro"); await comVolume(page, "empresa", "extremo");
  await page.evaluate((a) => localStorage.setItem("ajustes.empresa", JSON.stringify({ ...JSON.parse(localStorage.getItem("ajustes.empresa") || "{}"), ...a })), ajustes);
  for (const [i, tela] of ["/empresa", "/empresa/missoes", "/empresa/nova"].entries()) {
    await abrir(page, tela); if (i < 2) await expect(visiveis(page.getByText(titulo))).toHaveCount(1); await expect(oferece(page)).toHaveCount(0);
    for (const w of [320, 768, 1470, 2560]) {
      await largura(page, w); await limpa(page);
      if (process.env.CAPTURAS && [320, 1470].includes(w)) await page.screenshot({ path: `${process.env.CAPTURAS}/${nome.replaceAll(" ", "-")}-${i}-${w}.png` });
    }
  }
});
test("gerente, com a empresa encerrando: sabe a quem pedir, sem botão que não resolve", async ({ page }) => {
  await guardar(page, { local: { "ajustes.empresa": { encerramentoPedidoEm: "2026-12-09T09:00:00.000Z", quem: "g2" } } });
  await abrir(page, "/empresa"); await expect(page.getByText(/^A empresa está sendo encerrada/).first()).toBeVisible(); await expect(page.getByText(/Para desistir, peça a /).first()).toBeVisible(); await expect(page.locator("a").filter({ hasText: "sendo encerrada" })).toHaveCount(0); await limpa(page);
});
test("sem nada parado, o Início continua oferecendo Publicar", async ({ page }) => { await abrir(page, "/empresa"); expect(await oferece(page).count()).toBeGreaterThan(3); });
test("desistir em Conta devolve o Publicar", async ({ page }) => {
  await guardar(page, { local: { "ajustes.empresa": { encerramentoPedidoEm: "2026-12-09T09:00:00.000Z" } } });
  await abrir(page, "/empresa/conta"); await page.getByRole("button", { name: "Desistir de encerrar" }).click(); await page.getByRole("button", { name: "Confirmar desistência" }).click();
  await expect(page.getByText("Pedido em")).toHaveCount(0); await abrir(page, "/empresa"); expect(await oferece(page).count()).toBeGreaterThan(3);
});
