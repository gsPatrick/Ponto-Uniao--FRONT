/** Erros da reserva que já apareceram na tela. */
import { abrir, arrastarPonto, dados, expect, problema, test } from "../apoio/tela.js";

const PONTO = /^Arraste para reservar/;
/** Uma missão que dá para reservar, aberta pelo endereço. */
async function abrirMissao(page) {
  await abrir(page, "/autonomo/missoes");
  const livre = (await dados(page)).missions.find((m) => m.role === "caixa" && m.date === "2026-12-10" && m.start === 14);
  await abrir(page, `/autonomo/missoes?missao=${livre.id}`);
  await expect(page.getByRole("button", { name: PONTO }).filter({ visible: true })).toBeVisible();
  return livre.id;
}
const minha = async (page, id) => (await dados(page)).missions.find((m) => m.id === id).people.some((p) => p.id === "voce");
const arrastar = (page, parte) => arrastarPonto(page, PONTO, parte);

// 24/12/2026: a tela dizia "Esse lugar é seu" e só depois a recusa chegava. Causa: comemorava no gesto, sem esperar a resposta.
test("a tela não comemora a reserva quando outra pessoa ficou com o lugar", async ({ page }) => {
  const id = await abrirMissao(page);
  await problema(page, "mudou");
  // Guarda tudo o que passar pela tela: a comemoração errada durava menos de um segundo.
  await page.evaluate(() => { window.visto = ""; new MutationObserver(() => { window.visto += document.body.innerText; }).observe(document.body, { childList: true, subtree: true, characterData: true }); });
  await page.getByRole("button", { name: PONTO }).filter({ visible: true }).press("Enter");
  await expect(page.getByRole("alert").filter({ hasText: "O último lugar acabou de ser ocupado." })).toBeVisible();
  expect(await page.evaluate(() => window.visto)).not.toMatch(/Esse lugar é seu|Reservada/);
  expect(await minha(page, id)).toBe(false);
  await expect(page.getByRole("button", { name: PONTO }).filter({ visible: true })).toBeEnabled(); // o ponto voltou, e dá para tentar de novo
});
test("com a resposta certa, a tela comemora e o lugar fica com a pessoa", async ({ page }) => {
  const id = await abrirMissao(page);
  await arrastar(page, 1);
  await expect(page.getByText(/Esse lugar é seu/).first()).toBeVisible();
  expect(await minha(page, id)).toBe(true);
});
// 24/12/2026: a reserva saía com o ponto em 82% do caminho, sem a pessoa querer.
test("soltar o ponto antes do fim não reserva, e ele volta ao começo", async ({ page }) => {
  const id = await abrirMissao(page), ponto = page.getByRole("button", { name: PONTO }).filter({ visible: true });
  await arrastar(page, 0.85);
  await expect(ponto).toHaveCSS("transform", "matrix(1, 0, 0, 1, 0, 0)");
  expect(await minha(page, id)).toBe(false);
});
