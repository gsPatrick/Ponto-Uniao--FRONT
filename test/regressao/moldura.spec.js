/** A moldura das duas áreas: avisos do alto, menu da conta, sem internet, sessão vencida, termos, aplicativo antigo e saída. */
import { fotografar } from "../apoio/fotos.js";
import { abrir, cabe, comTema, expect, guardar, parada, publicarRegras, simular, test } from "../apoio/tela.js";
import { comVolume } from "../apoio/volumes.js";

const visivel = (l) => l.filter({ visible: true }).first();
const foto = async (page, nome) => { await parada(page); await cabe(page); await fotografar(page, `moldura ${nome}`); };
/** Outra aba gravou: a tela lê de novo, como o navegador faz. */
const outraAba = (page, chave, valor) => page.evaluate(([k, v]) => { localStorage.setItem(k, JSON.stringify(v)); window.dispatchEvent(new StorageEvent("storage", { key: k })); }, [chave, valor]);

// 25/12/2026: com um aviso só, o leitor de tela dizia "Avisos, 1 novos".
test("com um aviso novo, o leitor de tela ouve no singular", async ({ page }) => {
  await abrir(page, "/autonomo");
  const sino = visivel(page.getByRole("button", { name: /^Avisos/ })); await expect(sino).toHaveAccessibleName(/^Avisos, \d+ novos$/);
  await sino.click(); await page.getByRole("dialog").getByRole("button", { name: "Marcar todos" }).click();
  const lidos = () => page.evaluate(() => JSON.parse(localStorage.getItem("ajustes") || "{}").lidos ?? []);
  await expect.poll(async () => (await lidos()).length).toBeGreaterThan(1);
  await page.evaluate(() => { const s = JSON.parse(localStorage.getItem("ajustes")); s.lidos = s.lidos.slice(1); localStorage.setItem("ajustes", JSON.stringify(s)); });
  await page.reload(); await expect(visivel(page.getByRole("button", { name: /^Avisos/ }))).toHaveAccessibleName("Avisos, 1 novo");
});
for (const [area, dados, tipo] of [["autonomo", "Meus dados", "Autônomo"], ["empresa", "Dados da empresa", "Empresa"]]) {
  test(`${area}: menu da conta, sem internet, recusadas e sessão vencida`, async ({ page, context }) => {
    await comTema(page, "claro"); await page.setViewportSize({ width: 1470, height: 900 }); await abrir(page, `/${area}`);
    const conta = page.getByRole("button", { name: /Abrir o menu da conta$/ }); if (area === "autonomo") await expect(conta).toContainText(tipo);
    await conta.click(); for (const nome of [dados, "Personalização", "Configurações", "Ajuda"]) await expect(page.locator("#conta").getByRole("link", { name: nome, exact: true })).toBeVisible();
    await expect(page.locator("#conta").getByRole("button", { name: "Sair" })).toBeVisible(); await foto(page, `${area} conta`); await page.keyboard.press("Escape");
    await context.setOffline(true); await expect(page.getByText("Você está sem internet.")).toBeVisible();
    await outraAba(page, "ponto.fila", [{ id: "1", name: "x", at: Date.now() }]); await expect(page.getByText("Sem internet. 1 ação espera.")).toBeVisible();
    await outraAba(page, "ponto.fila", [{ id: "1", name: "x", at: Date.now() }, { id: "2", name: "x", at: Date.now() }]); await expect(page.getByText("Sem internet. 2 ações esperam.")).toBeVisible();
    await outraAba(page, "ponto.fila", []); await context.setOffline(false); await expect(page.getByText("Você está sem internet.")).toHaveCount(0);
    await outraAba(page, "ponto.recusadas", [{ id: "1", name: "x", at: Date.now(), why: "O lugar já foi preenchido." }]);
    await page.getByRole("button", { name: /1 ação não foi aceita/ }).click(); await expect(page.getByRole("dialog")).toContainText("O lugar já foi preenchido."); await foto(page, `${area} recusadas`);
    await page.getByRole("button", { name: "Entendi" }).click(); await expect(page.getByRole("button", { name: /não foi aceita/ })).toHaveCount(0);
    await page.evaluate(() => window.dispatchEvent(new Event("sessao"))); await expect(page.getByRole("dialog", { name: "Entre de novo" })).toContainText("Por segurança, sua sessão terminou."); await foto(page, `${area} sessão`);
  });
  test(`${area}: termos novos, aplicativo antigo e cartão do aplicativo`, async ({ page }) => {
    await comTema(page, "claro"); await simular(page, area, /^Termos novos/); await abrir(page, `/${area}`);
    const termos = page.getByRole("dialog", { name: "Os termos mudaram" }); await expect(termos).toContainText(/Você aceitou a versão .+\. Agora vale a .+\./); await expect(termos.getByRole("link").first()).toHaveAccessibleName(/ \(abre em outra aba\)$/); await foto(page, `${area} termos`);
    await termos.getByRole("button", { name: "Não aceito agora" }).click(); await expect(page.getByRole("dialog", { name: "Tudo bem não aceitar agora" })).toContainText(area === "empresa" ? "O saldo e as missões já publicadas continuam valendo." : "O que você já ganhou continua sendo seu.");
    await page.getByRole("button", { name: "Voltar aos termos" }).click(); await page.getByRole("button", { name: "Li e aceito" }).click(); await expect(page.getByRole("dialog")).toHaveCount(0);
    await abrir(page, `/${area}/configuracoes?topico=aplicativo`); await expect(page.getByText("Você está no navegador. O aplicativo abre direto da tela inicial.")).toBeVisible(); await foto(page, `${area} cartão`);
    await simular(page, area, /^Aplicativo antigo/); await abrir(page, `/${area}`); await expect(page.getByRole("heading", { name: "Atualize para continuar." })).toBeVisible(); await expect(page.getByRole("button", { name: "Atualizar agora" })).toBeVisible(); await foto(page, `${area} antigo`);
  });
}
test("primeiros passos dizem as horas e o dia que estão valendo nas regras", async ({ page }) => {
  await comTema(page, "claro"); await comVolume(page, "autonomo", "zero"); await abrir(page, "/autonomo");
  await expect(page.getByText("Até o seu primeiro Pix")).toBeVisible(); await foto(page, "passos");
  await publicarRegras(page, { CONFIRM_FROM: 40, CONFIRM_UNTIL: 6, PAYOUT_DAY: 3 });
  await expect(page.getByText("Entre 40 e 6 horas antes, diga à loja que você vai.")).toBeVisible(); await expect(page.getByText("A loja confirma as horas e o Pix sai na quarta.")).toBeVisible();
});
test("no aplicativo, os textos legais abrem em uma folha; sair se despede e leva à entrada", async ({ page }) => {
  await page.setViewportSize({ width: 1470, height: 900 }); await abrir(page, "/autonomo/regras");
  await page.evaluate(() => { document.documentElement.dataset.app = "autonomo"; }); await page.getByRole("link", { name: /^Termos de uso/ }).click();
  await expect(page.getByRole("dialog")).toContainText(/Versão .+, de .+\./); await foto(page, "leitura"); await page.getByRole("button", { name: "Fechar", exact: true }).last().click(); await expect(page.getByRole("dialog")).toHaveCount(0);
  // A foto pede menos movimento, e assim a saída vai direto para a entrada, sem despedida.
  await page.evaluate(() => { delete document.documentElement.dataset.app; }); await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.getByRole("button", { name: /Abrir o menu da conta$/ }).click(); await page.locator("#conta").getByRole("button", { name: "Sair" }).click();
  await expect(page.getByText(/^Até logo, .+\.$/)).toBeVisible(); await page.waitForURL(/\/entrar/);
});
// 25/12/2026, vistos nas fotos de 1470 px.
test("a foto da empresa no menu tem o fundo da marca em todas as telas", async ({ page }) => {
  await comTema(page, "claro"); await page.setViewportSize({ width: 1470, height: 900 });
  for (const tela of ["/empresa", "/empresa/faturas?aba=saldo", "/empresa/conta"]) {
    await abrir(page, tela); const cores = await page.getByRole("button", { name: /Abrir o menu da conta$/ }).evaluate((b) => [getComputedStyle(b.querySelector("[class*=face]")).backgroundColor, getComputedStyle(b).color]);
    expect(cores[0], tela).toBe(cores[1]);
  }
});
test("em Documentos, os títulos dos cartões lado a lado ficam na mesma altura", async ({ page }) => {
  await comTema(page, "claro"); await page.setViewportSize({ width: 1470, height: 900 });
  for (const [tela, um, outro] of [["/empresa/documentos", "Enviados pela empresa", "Saldo e gastos"], ["/autonomo/documentos", "Enviados por você", "Pagamentos"]]) {
    await abrir(page, tela); await parada(page); const topo = async (name) => (await page.getByRole("heading", { name, exact: true }).boundingBox()).y; expect(Math.abs((await topo(um)) - (await topo(outro))), tela).toBeLessThanOrEqual(1);
  }
});
test("com dois grupos lado a lado, o mais curto não estica as linhas", async ({ page }) => {
  await comTema(page, "claro");
  for (const [w, minimo] of [[1470, 76], [1920, 96]]) for (const tela of ["/empresa/conta", "/autonomo/perfil", "/autonomo/configuracoes?topico=armazenamento"]) {
    await page.setViewportSize({ width: w, height: 900 }); await abrir(page, tela); await parada(page);
    const linhas = await page.locator("li[data-item]").filter({ visible: true }).evaluateAll((l) => l.map((x) => { const c = getComputedStyle(x); return [x.dataset.item, x.offsetHeight, x.firstElementChild.offsetHeight + parseFloat(c.paddingTop) + parseFloat(c.paddingBottom) + 1]; }));
    expect(linhas.length, tela).toBeGreaterThan(2); expect(linhas.filter(([, alto, pede]) => alto > Math.max(minimo, pede) + 2), `${tela}, ${w}`).toEqual([]);
  }
});
test("aplicativo antigo: Sair da simulação tem contorno à vista nos dois temas", async ({ page }) => {
  await comTema(page, "claro"); await simular(page, "autonomo", /^Aplicativo antigo/);
  for (const tema of ["encontro", "tarde"]) {
    await page.evaluate((t) => localStorage.setItem("tema", t), tema); await abrir(page, "/autonomo"); await expect(page.locator("html")).toHaveAttribute("data-theme", tema);
    const [contorno, fundo, texto] = await page.getByRole("button", { name: "Sair da simulação" }).evaluate((b) => [getComputedStyle(b).boxShadow, getComputedStyle(b.closest("section")).backgroundColor, getComputedStyle(b).color]);
    expect(contorno, tema).toContain(texto); expect(texto, tema).not.toBe(fundo); await foto(page, `antigo ${tema}`);
  }
});
test("documento não aceito: Falar com o suporte fica direto no painel, sem moldura", async ({ page }) => {
  await comTema(page, "claro"); await guardar(page, { local: { ajustes: { docPedido: { doc: "endereco", motivo: "Não conseguimos aceitar este documento.", ate: "", recusado: true, suporte: true } } } }); await abrir(page, "/autonomo/documentos");
  await expect(page.getByRole("heading", { name: "Documento não aceito" })).toBeVisible(); const botao = page.getByRole("link", { name: "Falar com o suporte" });
  expect(await botao.evaluate((b) => getComputedStyle(b.parentElement).backgroundColor)).toBe("rgba(0, 0, 0, 0)"); await foto(page, "documento não aceito");
});
test("em Configurações, os cartões têm a altura do conteúdo e não esticam até o pé da tela", async ({ page }) => {
  await comTema(page, "claro"); await page.setViewportSize({ width: 1470, height: 1400 });
  for (const area of ["autonomo", "empresa"]) for (const topico of ["armazenamento", "privacidade", "seguranca"]) {
    await abrir(page, `/${area}/configuracoes?topico=${topico}`); await parada(page);
    // Em cada linha de cartões, o mais cheio termina logo depois da última linha dele.
    const sobras = await page.evaluate(() => {
      const linhas = new Map(); for (const ul of [...document.querySelectorAll("ul:has(> li[data-item])")].filter((x) => x.offsetHeight)) {
        const c = ul.parentElement.getBoundingClientRect(), topo = Math.round(c.top), sobra = c.bottom - ul.lastElementChild.getBoundingClientRect().bottom; linhas.set(topo, Math.min(linhas.get(topo) ?? Infinity, sobra));
      }
      return [...linhas.values()];
    });
    expect(sobras.length, topico).toBeGreaterThan(0); expect(Math.max(...sobras), `${area}, ${topico}`).toBeLessThanOrEqual(20); await foto(page, `${area} ${topico}`);
  }
});
