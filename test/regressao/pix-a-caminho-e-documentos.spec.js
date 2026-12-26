/** 25/12/2026. O Pix que espera o envio somava em "Recebido", e o documento pedido ou recusado aparecia "Aprovado" na lista. */
import { fotografar } from "../apoio/fotos.js";
import { abrir, expect, parada, simular, test } from "../apoio/tela.js";

const linha = (page, nome) => page.getByRole("main").getByRole("listitem").filter({ has: page.getByText(nome, { exact: true }) }).last();

test("o Pix a caminho fica fora de Recebido, da planilha e dos documentos", async ({ page }) => {
  await abrir(page, "/autonomo/ganhos"); const recebido = page.getByRole("button", { name: /^Recebido/ });
  await expect(recebido).toContainText("5 Pix"); await expect(recebido).toContainText("1.088,00");
  await simular(page, "autonomo", /^Pix a caminho/); await abrir(page, "/autonomo/ganhos");
  await expect(recebido).toContainText("4 Pix"); await expect(recebido).toContainText("860,00"); await expect(recebido).toContainText(/Mais R\$\s228,00.*a caminho/); // nenhum centavo some da tela
  await recebido.click(); await expect(page.getByRole("heading", { name: "Aguardando envio" })).toBeVisible();
  await expect(page.getByText(/2\smissões\. Aguardando envio$/)).toHaveCount(1);
  await abrir(page, "/autonomo/ganhos?aba=extrato"); await expect(page.getByText(/4 Pix, .*Mais R\$\s228,00.*a caminho/)).toBeVisible();
  const [baixado] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Baixar", exact: true }).click()]);
  const partes = []; for await (const p of await baixado.createReadStream()) partes.push(p);
  const planilha = Buffer.concat(partes).toString(); expect(planilha).toContain("Repasse"); expect(planilha).not.toContain("2026-12-04;");
  await abrir(page, "/autonomo/documentos"); await expect(linha(page, "Extrato completo")).toContainText("4 Pix");
});
for (const [area, doc] of [["autonomo", "Comprovante de endereço"], ["empresa", "Contrato social"]]) for (const [caso, diz] of [["Documento pedido", "Pedido, ainda não enviado"], ["Documento recusado", "Não aceito, envie outro"], [area === "autonomo" ? "Conta em verificação" : "Empresa em verificação", "Não aceito"]]) {
  test(`${area}, ${caso}: a lista diz a situação de agora`, async ({ page }) => {
    await simular(page, area, new RegExp(`^${caso}`)); await abrir(page, `/${area}/documentos`); await parada(page);
    const d = page.getByRole("main").getByRole("listitem").getByRole("button", { name: new RegExp(`^${doc}`) }); await expect(d).toHaveCount(1);
    await expect(d).toHaveText(`${doc}${diz}`);
    await d.click(); await expect(page.getByRole("dialog").getByText(diz, { exact: true })).toBeVisible();
  });
}
// 25/12/2026. Uma parte do Pix voltou: o valor muda de lugar, e em nenhuma tela pode aparecer somado nos dois.
test("parte de um Pix voltou: sai de Recebido e do extrato, entra uma vez no saldo", async ({ page }) => {
  const centavos = (t) => Number(t.match(/R\$\s?([\d.]+,\d{2})/)[1].replace(/\D/g, ""));
  const ler = async () => {
    await abrir(page, "/autonomo/ganhos"); await parada(page); const caminho = page.getByRole("region", { name: "Caminho do dinheiro" }), v = {};
    for (const nome of ["Disponível", "Recebido"]) v[nome] = centavos(await caminho.getByRole("button", { name: new RegExp(`^${nome}`) }).innerText());
    await abrir(page, "/autonomo/ganhos?aba=extrato"); await parada(page); v.extrato = centavos(await page.getByRole("main").locator("p[aria-live=polite]").filter({ hasText: / Pix, / }).innerText());
    await abrir(page, "/autonomo"); await parada(page); v.inicio = centavos(await page.getByRole("region", { name: "Seu saldo" }).innerText());
    return v;
  };
  const antes = await ler(); await simular(page, "autonomo", /^Parte de um Pix voltou/); const depois = await ler(), voltou = depois.Disponível - antes.Disponível;
  expect(voltou).toBeGreaterThan(0);
  expect(depois).toEqual({ Disponível: antes.Disponível + voltou, Recebido: antes.Recebido - voltou, extrato: antes.extrato - voltou, inicio: antes.inicio + voltou });
  await abrir(page, "/autonomo/ganhos?aba=extrato"); await fotografar(page, "extrato parte voltou", { altura: 4200 });
});
