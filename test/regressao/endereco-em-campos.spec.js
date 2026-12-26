/** Folha Endereço do Perfil: um campo para cada parte, o CEP preenche, e o que foi salvo volta igual. */
import { abrir, comTema, expect, guardar, test } from "../apoio/tela.js";
import { comVolume } from "../apoio/volumes.js";

const SE = { rua: "Praça da Sé", bairro: "Sé", cidade: "São Paulo", uf: "SP" };
const abrirFolha = async (page) => {
  await abrir(page, "/autonomo/perfil");
  await page.locator('[data-item="endereco"]').getByRole("button").first().click();
  const folha = page.getByRole("dialog"); await expect(folha.getByRole("heading", { name: "Endereço" })).toBeVisible(); return folha;
};
const campo = (folha, nome) => folha.getByLabel(nome, { exact: true });
const cep = (page, resposta) => page.route("**/api/cep/**", (r) => r.fulfill({ contentType: "application/json", body: JSON.stringify(resposta) }));

test("o CEP preenche, falta o número, e tudo volta igual depois de recarregar", async ({ page }) => {
  await cep(page, SE); let f = await abrirFolha(page);
  await expect(campo(f, "Rua")).toHaveValue("Rua Exemplo"); await expect(campo(f, "Número")).toHaveValue("100"); await expect(campo(f, "Bairro")).toHaveValue("Centro");
  await campo(f, "CEP").fill("01001-000");
  await expect(campo(f, "Rua")).toHaveValue("Praça da Sé"); await expect(campo(f, "Cidade")).toHaveValue("São Paulo"); await expect(campo(f, "Estado")).toHaveAttribute("readonly", "");
  await expect(campo(f, "Número")).toHaveValue(""); await expect(campo(f, "Número")).toBeFocused();
  await f.getByRole("button", { name: "Salvar" }).click(); await expect(f.getByRole("alert")).toHaveText("Sem número? Escreva SN.");
  await campo(f, "Número").fill("1"); await campo(f, "Complemento").fill("Casa 2"); await f.getByRole("button", { name: "Salvar" }).click(); await expect(f).toBeHidden();
  f = await abrirFolha(page);
  for (const [nome, valor] of [["CEP", "01001-000"], ["Rua", "Praça da Sé"], ["Número", "1"], ["Complemento", "Casa 2"], ["Bairro", "Sé"], ["Cidade", "São Paulo"], ["Estado", "SP"]]) await expect(campo(f, nome)).toHaveValue(valor);
});
test("busca fora do ar: dá para escrever tudo à mão", async ({ page }) => {
  await cep(page, null); const f = await abrirFolha(page);
  await campo(f, "CEP").fill("01001-000"); await expect(f).toContainText("A busca está fora do ar. Preencha abaixo.");
  await campo(f, "Cidade").fill("São Paulo"); await campo(f, "Estado").fill("sp"); await expect(campo(f, "Estado")).toHaveValue("SP");
  await f.getByRole("button", { name: "Salvar" }).click(); await expect(f).toBeHidden();
});
for (const [w, h] of [[320, 640], [390, 844], [768, 1024], [1470, 778], [2560, 1300]]) for (const tema of ["claro", "escuro"]) test(`cabe em ${w} no ${tema}, sem dados, comum e extremo`, async ({ page }) => {
  await page.setViewportSize({ width: w, height: h }); await cep(page, SE); await comTema(page, tema);
  for (const volume of ["comum", "extremo", "zero"]) {
    await comVolume(page, "autonomo", volume); const f = await abrirFolha(page);
    if (volume === "comum") { await campo(f, "CEP").fill("01001-000"); await expect(campo(f, "Rua")).toHaveValue("Praça da Sé"); }
    expect(await f.evaluate((el) => [el, ...el.querySelectorAll("*")].filter((x) => x.tagName !== "INPUT" && x.scrollWidth > x.clientWidth + 1 && getComputedStyle(x).overflowX !== "visible").length)).toBe(0);
    const [a, b] = await Promise.all(["Número", "Complemento"].map((n) => campo(f, n).boundingBox())); expect(Math.abs(a.y - b.y)).toBeLessThan(1); expect(b.x).toBeGreaterThan(a.x + a.width);
    if (process.env.CAPTURAS) await page.screenshot({ path: `${process.env.CAPTURAS}/end-${w}-${tema}-${volume}.png`, animations: "disabled" });
  }
});
