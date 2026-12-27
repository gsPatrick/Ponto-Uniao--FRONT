/** 26/12/2026: a área do admin é a terceira do mesmo aplicativo. Entrada de todos, mesma moldura, e nada dela à vista de quem não é. */
import { abrir, comTema, expect, guardar, largura, noAdmin, parada, test } from "../apoio/tela.js";

const DELA = /admin|Pix para fazer|O que fazer|Davi/i;
const entrar = async (page, email) => {
  await abrir(page, "/entrar"); const login = page.getByRole("button", { name: "Fazer login" }), campo = page.getByRole("textbox", { name: "E-mail" });
  await expect(login.or(campo).first()).toBeVisible(); if (await login.isVisible()) await login.click();
  await campo.fill(email); await page.getByLabel("Senha", { exact: true }).fill("12345678"); await page.getByRole("button", { name: "Entrar", exact: true }).last().click();
};
test("na entrada de todos, a conta de admin pede o código e cai em /admin", async ({ page }) => {
  await entrar(page, "admin@exemplo.com");
  await expect(page.getByRole("heading", { name: "Digite o código" })).toBeVisible(); expect(await page.locator("body").innerText()).not.toMatch(/Pix para fazer|área do admin/i);
  expect(await page.evaluate(() => localStorage.getItem("ponto.sessao.admin")), "a sessão só nasce depois do código").toBeNull();
  await page.locator("form input").first().fill("123456"); await page.getByRole("button", { name: "Abrir minha área" }).click(); await page.waitForURL(/\/admin$/);
  await expect(page.getByRole("heading", { name: "Pix para fazer" })).toBeVisible(); expect(await page.evaluate(() => scrollY), "chega no topo").toBe(0);
});
test("a entrada e o cadastro não dizem que existe conta de admin", async ({ page }) => {
  for (const tela of ["/entrar", "/entrar?tela=entrar", "/entrar?tela=cadastro"]) { await abrir(page, tela); expect(await page.locator("body").innerText()).not.toMatch(/admin|equipe/i); }
});
test("quem não é admin não vê nada da área e vai para a dele", async ({ page }) => {
  const visto = []; await page.exposeFunction("viu", (t) => visto.push(t));
  await page.addInitScript(() => new MutationObserver(() => { if (location.pathname.startsWith("/admin") && document.body) window.viu(document.body.innerText); }).observe(document, { childList: true, subtree: true }));
  await page.goto("/admin", { waitUntil: "commit" }); await page.waitForURL(/\/entrar/);
  for (const area of ["autonomo", "empresa"]) {
    await page.evaluate((a) => { localStorage.clear(); localStorage.setItem(`ponto.sessao.${a}`, "1"); }, area);
    await page.goto("/admin/configuracoes", { waitUntil: "commit" }); await page.waitForURL(new RegExp(`/${area}$`));
  }
  expect(visto.filter((t) => DELA.test(t))).toEqual([]);
});
test("/painel e /equipe levam a /admin, e a área fica fora das buscas", async ({ page }) => {
  await noAdmin(page); for (const c of ["/painel", "/equipe"]) { await abrir(page, c); await expect(page).toHaveURL(/\/admin$/); }
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/); await expect(page.locator('link[rel="manifest"]')).toHaveAttribute("href", "/admin.webmanifest");
});
const contraste = (el) => {
  const nums = (c) => { const x = document.createElement("canvas").getContext("2d"); x.fillStyle = c; x.fillRect(0, 0, 1, 1); return [...x.getImageData(0, 0, 1, 1).data].slice(0, 3); };
  const luz = (c) => { const [r, g, b] = nums(c).map((v) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const s = getComputedStyle(el), [a, b] = [luz(s.color), luz(s.backgroundColor)].toSorted((x, y) => y - x); return (a + 0.05) / (b + 0.05);
};
for (const tema of ["claro", "escuro"]) test(`contagem do menu, tema ${tema}: à vista aberto, recolhido e no celular, com contraste`, async ({ page }) => {
  await comTema(page, tema); await noAdmin(page); await largura(page, 1470); await abrir(page, "/admin");
  const n = () => page.locator("a[href='/admin'] span").filter({ hasText: /^\W*\d+/ }).filter({ visible: true }).first();
  for (const menu of ["aberto", "recolhido"]) { await page.evaluate((m) => localStorage.setItem("menu", m), menu); await page.reload(); await expect(n()).toBeVisible(); expect(await n().evaluate(contraste)).toBeGreaterThan(4.5); }
  await largura(page, 390); await expect(n()).toBeVisible(); await expect(n()).toBeInViewport({ ratio: 1 });
});
// 25/12/2026: com o menu recolhido, a etiqueta cobria metade do ícone. Mede com 1, 2 e 3 dígitos, no trilho e nos dois jeitos da barra do celular.
for (const [onde, w, h, barra] of [["recolhido, 700 px de altura", 1472, 700], ["recolhido, 720 px de altura", 1472, 720], ["celular 320", 320, 700], ["celular 390", 390, 760], ["celular 320 só com ícones", 320, 700, "icones"], ["celular 390 só com ícones", 390, 760, "icones"], ["celular deitado", 780, 360]])
  test(`contagem do menu não encosta no ícone nem sai da tela: ${onde}`, async ({ page }) => {
    await guardar(page, { local: { menu: "recolhido", ...(barra && { barra }) } }); await noAdmin(page); await page.setViewportSize({ width: w, height: h }); await abrir(page, "/admin");
    if (barra) await expect(page.locator("html")).toHaveAttribute("data-barra", barra);
    await expect(page.locator("#menu a[href='/admin'] span").filter({ hasText: /^\W*\d+/ })).toBeVisible(); await parada(page);
    const ruins = await page.evaluate(() => {
      const trilho = document.querySelector("#menu").getBoundingClientRect().right || innerWidth, erros = []; let vistas = 0;
      for (const e of [...document.querySelectorAll("#menu nav :is(a, button) > span")].filter((x) => x.offsetWidth && /esperando você$/.test(x.textContent))) for (const v of ["8", "48", "99+"]) {
        [...e.childNodes].find((n) => n.nodeType === 3).data = v; vistas++;
        const a = e.getBoundingClientRect(), i = e.parentElement.querySelector("svg").getBoundingClientRect();
        const longe = a.left >= i.right + 1 || a.bottom <= i.top - 1; if (!longe || a.right > Math.min(trilho, innerWidth) || a.top < 0) erros.push(`${e.parentElement.innerText.trim()}: ${v}, ${a.left - i.right} do ícone, até ${a.right}`);
      }
      return vistas ? erros : ["nenhuma contagem"];
    });
    expect(ruins).toEqual([]);
  });
test("celular: Início e Configurações na barra; menu do pé sai e volta para a entrada", async ({ page }) => {
  await noAdmin(page); await largura(page, 390); await abrir(page, "/admin");
  await page.getByRole("link", { name: "Configurações" }).filter({ visible: true }).click(); await expect(page).toHaveURL(/configuracoes/);
  await largura(page, 1470); await abrir(page, "/admin"); await page.getByRole("button", { name: /^Davi Moraes/ }).click(); await page.getByRole("button", { name: /^Sair/ }).click();
  const sim = page.getByRole("dialog").getByRole("button", { name: /^Sair/ }); if (await sim.isVisible().catch(() => false)) await sim.click();
  await page.waitForURL(/\/entrar/); expect(await page.evaluate(() => localStorage.getItem("ponto.sessao.admin"))).toBeNull();
});
test("ocultar valores esconde todos os reais do Início, e Configurações guarda a escolha", async ({ page }) => {
  await noAdmin(page); await guardar(page, { local: { "ajustes.admin": { ocultar: true } } }); await abrir(page, "/admin");
  const main = page.locator("main"); await expect(main.getByText("R$ •••").first()).toBeVisible(); expect((await main.innerText()).match(/R\$\s?\d[\d.,]*/g) ?? []).toEqual([]);
  await page.getByRole("button", { name: "Ocultar valores" }).click(); await expect(main).toContainText("6.259,88");
});
test("Simular troca o volume; o sino marca como lido; os atalhos abrem telas que existem", async ({ page }) => {
  await noAdmin(page); await abrir(page, "/admin/configuracoes?topico=armazenamento"); await page.locator('[data-item="simular"]').getByRole("button").first().click();
  await page.getByRole("dialog").getByRole("button", { name: /^Primeiro dia/ }).click(); await expect(page).toHaveURL(/\/admin$/); await expect(page.getByRole("heading", { name: "Tudo em dia" })).toBeVisible();
  await page.evaluate(() => localStorage.setItem("ajustes.admin", JSON.stringify({ volume: "comum" }))); await page.reload();
  await page.getByRole("button", { name: /^Avisos, \d+ novos$/ }).click(); await expect(page.getByRole("dialog")).toContainText(/Pix|Antecipa/); await page.getByRole("dialog").getByRole("button", { name: "Marcar todos" }).click(); await expect(page.getByRole("dialog")).toContainText("Tudo visto"); await page.keyboard.press("Escape"); await expect(page.getByRole("button", { name: /^Avisos/ }).first()).not.toHaveAccessibleName(/novo/);
  const idas = await page.locator("main a[href^='/admin']").evaluateAll((l) => l.map((a) => a.getAttribute("href"))); expect(idas.length).toBeGreaterThan(3);
  for (const h of new Set(idas)) expect((await page.request.get(h)).status(), h).toBe(200);
});
test("nada da área fica guardado para abrir sem internet", async ({ page }) => {
  await noAdmin(page); await abrir(page, "/admin"); await expect(page.getByRole("heading", { name: "Últimas ações" })).toBeVisible();
  expect(await page.evaluate(async () => { const l = []; for (const n of await caches.keys()) for (const r of await (await caches.open(n)).keys()) if (new URL(r.url).pathname.startsWith("/admin")) l.push(r.url); return l; })).toEqual([]);
});
for (const [w, h] of [[390, 844], [820, 1180], [1470, 900]]) test(`primeira tela em ${w}: o Pix para fazer e a primeira tarefa da agenda aparecem sem rolar`, async ({ page }) => {
  await noAdmin(page); await page.setViewportSize({ width: w, height: h }); await abrir(page, "/admin");
  const casa = page.locator("main"), linha = casa.getByRole("listitem").filter({ hasText: "Cobrar fatura vencida" });
  await expect(casa.getByRole("heading", { name: "Pix para fazer" })).toBeInViewport({ ratio: 1 }); await expect(linha.getByText("Padaria Exemplo")).toBeInViewport({ ratio: 1 });
  const barra = page.locator("nav").filter({ visible: true }).last(), topo = w < 1000 ? (await barra.boundingBox()).y : h, caixa = await linha.boundingBox(); expect(caixa.y + caixa.height, "atrás da barra do celular").toBeLessThanOrEqual(topo + 1);
});
test("agenda com muitos dados: o \"e mais N\" não é cortado e \"Mostrar mais\" abre o resto", async ({ page }) => {
  await noAdmin(page); await guardar(page, { local: { "ajustes.admin": { volume: "muitos" } } }); await largura(page, 320); await abrir(page, "/admin");
  await expect(page.getByText(/ e mais\s243$/)).toBeVisible(); const mais = page.getByRole("button", { name: /^Mostrar mais/ }); await mais.click();
  await expect(page.getByText("Enviar camiseta")).toBeVisible(); await page.getByRole("button", { name: "Mostrar menos" }).click(); await expect(page.getByText("Enviar camiseta")).toBeHidden();
});
test("Início: linha que abre outra tela tem seta e nenhum texto sublinhado; a que não abre não tem; os textos não colam", async ({ page }) => {
  await noAdmin(page); await largura(page, 1470); await abrir(page, "/admin"); const casa = page.locator("main"), idas = casa.locator("li a[href^='/admin/pix']"); expect(await idas.count()).toBeGreaterThan(5);
  // O sublinhado de um link desce para todo o texto dentro dele: vale o do próprio link e o de cada parte.
  expect(await idas.evaluateAll((l) => l.flatMap((a) => [a, ...a.querySelectorAll("*")]).filter((e) => getComputedStyle(e).textDecorationLine !== "none").length)).toBe(0);
  expect(await idas.evaluateAll((l) => l.filter((a) => !a.querySelector(":scope > span:last-child > svg")).length)).toBe(0);
  // Quem não abre nada não tem seta.
  expect(await casa.locator("li:not(:has(a, button))").evaluateAll((l) => l.filter((x) => x.querySelector("path[d^='M9 5l7 7']")).map((x) => x.textContent))).toEqual([]);
  const chave = casa.getByRole("link", { name: /^Chave Pix trocada/ }); expect((await chave.innerText()).split("\n").map((t) => t.trim())).toContain("Já contado acima");
});
