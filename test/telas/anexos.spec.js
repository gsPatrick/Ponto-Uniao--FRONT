/** Anexos do suporte nas duas áreas: escolher, falhar, tentar de novo, tirar, enviar, abrir e apagar. */
import { expect, problema, test } from "../apoio/tela.js";

const PDF = { name: "nota.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.4\n1 0 obj<</Type/Catalog>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF") };
const FOTO = { name: "IMG_7.png", mimeType: "image/png", buffer: Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==", "base64") };
const guardados = (page) => page.evaluate(() => new Promise((ok) => { const r = indexedDB.open("ponto-anexos", 1); r.onupgradeneeded = () => r.result.createObjectStore("arquivos", { keyPath: "id" }); r.onsuccess = () => { const q = r.result.transaction("arquivos").objectStore("arquivos").count(); q.onsuccess = () => { r.result.close(); ok(q.result); }; }; }));

for (const area of ["autonomo", "empresa"]) test(`${area}: anexa, corrige a falha sem perder o texto, envia, abre e apaga`, async ({ page }) => {
  await page.goto(`/${area}/configuracoes?topico=ajuda`); // no celular o tópico não tem h1, por isso não usa abrir()
  await page.getByRole("button", { name: /^Falar com o suporte/ }).first().click();
  const folha = page.getByRole("dialog").last(), campo = folha.locator("input[type=file]"), enviar = folha.getByRole("button", { name: "Enviar", exact: true });
  await folha.getByRole("button", { name: "Pagamento" }).click();
  await folha.getByRole("textbox").fill("O Pix não chegou, segue o extrato.");
  await campo.setInputFiles(FOTO);
  await expect(folha.getByText("IMG_7.jpg")).toBeVisible();
  await expect(folha.getByRole("progressbar")).toHaveCount(0);
  await problema(page, "servidor");
  await campo.setInputFiles(PDF);
  await expect(folha.getByRole("button", { name: "Tentar de novo" })).toBeVisible();
  await expect(enviar).toBeDisabled();
  await problema(page, "");
  await folha.getByRole("button", { name: "Tentar de novo" }).click();
  await expect(enviar).toBeEnabled();
  await expect(folha.getByRole("textbox")).toHaveValue("O Pix não chegou, segue o extrato.");
  await campo.setInputFiles({ name: "falso.jpg", mimeType: "image/jpeg", buffer: Buffer.from("<svg onload=alert(1)>") });
  await expect(folha.getByText(/Este tipo de arquivo não entra aqui/)).toBeVisible();
  await folha.getByRole("button", { name: "Tirar falso.jpg" }).click();
  await enviar.click();
  await page.getByRole("button", { name: /^Pagamento/ }).first().click();
  const conversa = page.getByRole("dialog").last();
  await conversa.getByRole("button", { name: "Abrir IMG_7.jpg" }).click();
  await expect(page.getByRole("dialog").last().getByText("Anexo da conversa")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("heading", { name: "IMG_7.jpg" })).toHaveCount(0);
  await expect(page.getByRole("list", { name: "Conversa" })).toBeVisible();
  expect(await guardados(page)).toBe(2);
  expect(await page.evaluate(() => Object.values(localStorage).join("").includes("base64"))).toBe(false);
  await page.getByRole("button", { name: "Já resolvi, encerrar pedido" }).click();
  await page.getByRole("button", { name: "Apagar pedido" }).click();
  await expect.poll(() => guardados(page)).toBe(0);
});
