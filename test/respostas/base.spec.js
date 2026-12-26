/** Cada resposta possível da base, nas duas áreas: nenhuma tela fica em branco, mostra erro cru ou o exemplo. */
import { abrir, expect } from "../apoio/tela.js";
import { demora, enorme, fingirApi, listasVazias, nulo, recusa, semCampo, test, TODAS } from "../apoio/api-de-mentira.js";
import { QUEBRADO } from "../apoio/volumes.js";

const TELAS = { autonomo: ["/autonomo", "/autonomo/missoes", "/autonomo/ganhos", "/autonomo/perfil"], empresa: ["/empresa", "/empresa/missoes", "/empresa/faturas", "/empresa/conta"] };
const limpa = async (page, onde) => { const t = await page.locator("body").innerText(); expect.soft(t, onde).not.toMatch(QUEBRADO); expect.soft(t, onde).not.toMatch(/Marina Alves/); };
const FORA = ["nao-entrou"]; // leva ao aviso de sessão: testado embaixo
for (const area of ["autonomo", "empresa"]) {
  test(`${area}: qualquer falha da base mostra a tela de tentar de novo, e tentar funciona`, async ({ page }) => {
    test.setTimeout(240_000);
    const api = await fingirApi(page, area), certa = () => ({ corpo: api.agora() });
    await abrir(page, `/${area}`);
    for (const [nome, resposta] of Object.entries(TODAS).filter(([n]) => !FORA.includes(n))) {
      api.quando(`GET /${area}/base`, resposta);
      await page.evaluate((a) => localStorage.removeItem(`ponto.base.${a}`), area); await page.reload();
      await expect(page.getByText("Esta tela não abriu."), nome).toBeVisible({ timeout: 45_000 });
      api.quando(`GET /${area}/base`, certa);
      await page.getByRole("button", { name: "Tentar de novo" }).click();
      await expect(page.getByText("Esta tela não abriu."), nome).toBeHidden(); await expect(page.getByText("Tudo atualizado.")).toBeVisible();
    }
  });
  test(`${area}: sessão vencida abre o aviso, e demora mostra a espera, não o vazio`, async ({ page }) => {
    const api = await fingirApi(page, area), certa = { corpo: api.agora() };
    api.quando(`GET /${area}/base`, demora(4000, certa));
    await page.goto(`/${area}`); await expect(page.locator("h1").filter({ visible: true }).first()).toBeVisible({ timeout: 45_000 }); await limpa(page, "depois da demora");
    api.quando(`GET /${area}/base`, recusa("nao-entrou")); await page.evaluate(() => window.dispatchEvent(new Event("procurar")));
    await expect(page.getByRole("dialog", { name: "Entre de novo" })).toBeVisible();
  });
  for (const [nome, estrago] of Object.entries({
    "listas vazias": listasVazias, "tudo nulo por dentro das missões": (b) => { for (const k of Object.keys(b.missions[0]).filter((k) => !["id", "date"].includes(k))) nulo(`missions.*.${k}`)(b); },
    "partes faltando": (b) => { for (const k of Object.keys(b).filter((k) => !["settings", "missions"].includes(k))) semCampo(k)(b); }, "partes nulas": (b) => { for (const k of Object.keys(b).filter((k) => !["settings", "missions"].includes(k))) nulo(k)(b); },
    "opções nulas": nulo("settings.*"), "opções faltando": semCampo("settings.*"), "textos enormes": (b) => { for (const k of ["place", "notes", "address"]) enorme(`missions.*.${k}`)(b); if (b.worker) enorme("worker.name", 200)(b); },
  })) test(`${area}: ${nome}`, async ({ page }) => {
    test.setTimeout(180_000);
    const api = await fingirApi(page, area); api.base(estrago);
    for (const tela of TELAS[area]) { await abrir(page, tela); await expect(page.getByText("Esta tela não abriu.")).toBeHidden(); await limpa(page, tela); }
  });
}
