/**
 * 25/12/2026: a regra mudava com uma folha aberta, a dos termos entrava por cima, e a pessoa recomeçava o pedido.
 * Causa: a folha dos termos abria assim que a versão subia, sem olhar o que estava na tela.
 */
import { abrir, expect, publicarRegras, test } from "../apoio/tela.js";

const TEXTO = "O saldo não entrou na conta.";
const termos = (page) => page.getByRole("heading", { name: "Os termos mudaram" });
const mudar = (page) => publicarRegras(page, { CANCEL_UNTIL: 4 });
/** O relógio da página anda, e os termos continuam esperando. */
const esperando = async (page) => { await page.clock.runFor(5000); await expect(termos(page)).toHaveCount(0); };
async function aceitar(page) {
  await expect(termos(page)).toBeVisible();
  await page.getByRole("button", { name: "Li e aceito" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
}
async function suporte(page, area) { await abrir(page, `/${area}/configuracoes?topico=ajuda`); return escrever(page); }
async function escrever(page) {
  await page.locator('[data-item="suporte"]').getByRole("button").filter({ visible: true }).first().click();
  const folha = page.getByRole("dialog", { name: "Falar com o suporte" }), texto = folha.getByLabel("O que aconteceu?");
  await texto.fill(TEXTO);
  return { folha, texto };
}

test("autônomo: a folha de antecipar continua aberta, com a mesma escolha, quando os termos mudam", async ({ page }) => {
  await abrir(page, "/autonomo/ganhos");
  await page.getByRole("button", { name: /antecipar/i }).filter({ visible: true }).first().click();
  const folha = page.getByRole("dialog"), marca = folha.getByRole("checkbox").first();
  await marca.focus(); await page.keyboard.press("Space"); const antes = await marca.isChecked();
  await mudar(page); await esperando(page);
  await expect(folha).toBeVisible(); expect(await marca.isChecked()).toBe(antes);
  await folha.getByRole("button", { name: "Fechar" }).click(); await aceitar(page);
});
for (const area of ["autonomo", "empresa"]) test(`${area}: o texto escrito continua na folha, e os termos vêm quando ela fecha`, async ({ page }) => {
  const { folha, texto } = await suporte(page, area);
  await mudar(page); await esperando(page); await expect(texto).toHaveValue(TEXTO);
  await folha.getByRole("button", { name: "Fechar" }).click(); await aceitar(page);
});
test("folha fechada pelo voltar do aparelho libera os termos", async ({ page }) => {
  await suporte(page, "empresa"); await mudar(page); await esperando(page);
  await page.keyboard.press("Escape"); await aceitar(page); // o voltar do Android chega à folha como Esc
});
test("folha que abre outra folha: os termos esperam a segunda fechar", async ({ page }) => {
  await abrir(page, "/empresa/configuracoes?topico=ajuda");
  await page.locator('[data-item="whats"]').getByRole("button").filter({ visible: true }).first().click();
  await expect(page.getByRole("dialog")).toBeVisible(); await mudar(page); await esperando(page);
  await page.getByRole("dialog").getByRole("button", { name: /suporte|escrever|aplicativo/i }).first().click();
  const segunda = page.getByRole("dialog", { name: "Falar com o suporte" });
  await expect(segunda).toBeVisible(); await esperando(page); await expect(segunda).toBeVisible();
  await segunda.getByRole("button", { name: "Fechar" }).click(); await aceitar(page);
});
test("trocar de tela com a folha aberta libera os termos", async ({ page }) => {
  await abrir(page, "/empresa/configuracoes?topico=ajuda"); await page.getByRole("navigation", { name: "Menu" }).getByRole("link", { name: "Saldo" }).click();
  await expect(page).toHaveURL(/faturas/); await page.goBack(); await expect(page).toHaveURL(/configuracoes/);
  const { folha } = await escrever(page); await mudar(page); await esperando(page);
  await page.goForward(); await expect(page).toHaveURL(/faturas/); await expect(folha).toHaveCount(0); await aceitar(page);
});
test("ação que deu certo: a mensagem de sucesso sai antes de os termos entrarem", async ({ page }) => {
  const { folha } = await suporte(page, "empresa"); await folha.getByRole("button", { name: "Cadastro" }).click(); await mudar(page);
  await page.evaluate(() => { // guarda se os dois apareceram juntos
    window.juntos = false; const ver = () => { if (/Pedido enviado/.test(document.body.innerText) && document.querySelector("#termos-novos")) window.juntos = true; };
    new MutationObserver(ver).observe(document.body, { subtree: true, childList: true });
  });
  await folha.getByRole("button", { name: "Enviar" }).click(); await expect(page.getByText(/^Pedido enviado/)).toBeVisible();
  await expect(termos(page)).toBeVisible(); expect(await page.evaluate(() => window.juntos)).toBe(false); await aceitar(page);
});
test("sem folha aberta, os termos vêm na hora, e voltam em toda abertura até a pessoa aceitar", async ({ page }) => {
  await abrir(page, "/autonomo"); await mudar(page); await expect(termos(page)).toBeVisible();
  await abrir(page, "/autonomo/ganhos"); await expect(termos(page)).toBeVisible(); await aceitar(page);
  await abrir(page, "/autonomo"); await esperando(page);
});
test("Publicar: o que foi preenchido na tela continua lá depois do aceite", async ({ page }) => {
  await abrir(page, "/empresa/nova");
  const turno = page.getByRole("group", { name: "Turnos prontos" }).getByRole("button").last(), dia = page.getByRole("group", { name: "Atalhos de dias" }).getByRole("button").first();
  await turno.click(); await dia.click(); await expect(turno).toHaveAttribute("aria-pressed", "true");
  const antes = await page.getByRole("complementary", { name: "Resumo" }).textContent();
  await mudar(page); await aceitar(page);
  await expect(turno).toHaveAttribute("aria-pressed", "true");
  expect(await page.getByRole("complementary", { name: "Resumo" }).textContent()).toBe(antes);
});
