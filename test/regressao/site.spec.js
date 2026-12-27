/**
 * 25/12/2026: o site. A redação é fixa; contatos, dados da empresa, funções, números de regra, partes ligadas e dúvidas vêm do painel.
 * Vazio some, regra trocada muda a frase, e a página cabe em todas as larguras.
 */
import { fotografar } from "../apoio/fotos.js";
import { abrir, expect, guardar, parada, publicarRegras, reagiu, test } from "../apoio/tela.js";
import { ROLES } from "../../lib/missions.js";

const LARGURAS = [320, 390, 768, 1024, 1470, 2560];
const IDS = ["aplicativo", "como-instalar", "qualquer-lugar", "trabalhar", "empresas", "escala", "quando-usar", "como-funciona", "funcoes", "conta-propria", "duvidas", "comecar"];
const com = async (page, config, caminho = "/") => { await guardar(page, { local: { "ponto.config": config } }); await abrir(page, caminho); };
const naPagina = (page) => page.locator("main > section").evaluateAll((l) => l.map((e) => e.id).filter(Boolean));
/** Tudo que o painel preenche no site, no tamanho máximo. */
const CHEIO = {
  contatos: { whatsapp: "5511987654321", telefone: "08001234567", email: "atendimento.da.plataforma@pontouniao.com.br", horario: "De segunda a sexta, das 8h às 20h, e aos sábados, das 9h às 13h, menos feriado.".slice(0, 80), endereco: "Avenida Brigadeiro Faria Lima, 12345, conjunto 1234, Jardim Paulistano, São Paulo, SP, 01452-002, perto da estação", redes: ["instagram", "facebook", "linkedin", "youtube", "tiktok", "x"].map((r) => ({ rede: r, url: `https://www.${r}.com/pontouniao` })) },
  empresa: { rodape: "Quem trabalha pelo Ponto União atua por conta própria, escolhe as missões que quer e combina o horário com cada uma das lojas em que decide trabalhar hoje.".slice(0, 160) },
};
const LONGAS = [...ROLES.map((r) => ({ ...r, name: `${r.name} e apoio geral na loja inteira`.slice(0, 40), rate: 1000 })), { id: "nova", name: "Função criada pela equipe do Ponto União".slice(0, 40), rate: 1000, text: "Explicação comprida desta função, com tudo que a pessoa faz no dia. ".repeat(5).slice(0, 280) }];

/** O site esconde o que passa da borda: aqui a medida é de cada texto e botão, e não da página. */
async function sobrando(page) {
  const ruins = {};
  // Cada parte entra de lado quando chega à tela: passa por todas antes de medir.
  await page.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 400) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 40)); } scrollTo(0, 0); }); await parada(page);
  for (const width of LARGURAS) {
    await page.setViewportSize({ width, height: 900 }); await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
    const fora = await page.evaluate(() => [...document.querySelectorAll("main h2, main h3, main p, main a, main button, main dt, main dd, main li, header a, footer a, footer p")]
      .filter((e) => e.checkVisibility() && !e.closest("[aria-hidden=true]") && !e.classList.contains("sr-only")).filter((e) => { const r = e.getBoundingClientRect(); return r.width > 1 && (r.right > innerWidth + 1 || r.left < -1); }).map((e) => `${e.tagName} ${e.textContent.trim().slice(0, 40)}`));
    if (fora.length) ruins[width] = fora.slice(0, 5);
  }
  return ruins;
}

test("o HTML do servidor já traz as doze partes, o texto certo, a descrição e nenhuma taxa", async ({ page }) => {
  await abrir(page, "/"); const html = await (await page.request.get("/")).text();
  for (const t of ["Leve o Ponto União no bolso.", "Da missão ao Pix.", "Ficou alguma dúvida?", "Cadastro conferido", "Paga antes, com saldo, e vê o total antes de publicar."]) expect(html).toContain(t);
  expect(html).toContain("Lojas publicam missões com função, horário e valor."); expect(html.replace(/\\?"reserva\\?":\[\[.*?\]\]/g, "")).not.toMatch(/\b10\s*%/); // "reserva" é quanto a pessoa guarda do ganho dela
  expect((await naPagina(page)).filter((id) => IDS.includes(id))).toEqual(IDS);
});
test("texto de página que chegue pelo painel não muda o site", async ({ page }) => {
  await com(page, { site: { abertura: { texto: "Texto trocado" }, secoes: [{ id: "escala", ligado: false }] } }); await expect(page.getByText("Lojas perto de você precisam de gente")).toBeVisible();
  await expect(page.getByText("Texto trocado")).toHaveCount(0); await expect(page.locator("#escala")).toBeAttached();
});
test("título e descrição da busca são fixos nas três páginas", async ({ page }) => {
  for (const [url, title, description] of [
    ["/", "Ponto União | Trabalho por missão, perto de você", "Lojas publicam missões com função, horário e valor. Você escolhe a sua e trabalha por conta própria."],
    ["/autonomo/baixar", "Baixar o aplicativo | Ponto União", "Veja missões, faça o check-in e acompanhe o seu Pix pelo celular."],
    ["/empresa/baixar", "Baixar o aplicativo para empresas | Ponto União", "Publique missões, veja quem chegou e confirme as horas pelo celular."],
  ]) {
    await com(page, { sitemeta: { inicio: { titulo: "Trocado", descricao: "Trocada" } } }); await page.goto(url);
    await expect(page).toHaveTitle(title); await expect(page.locator('meta[name="description"]')).toHaveAttribute("content", description);
  }
});
test("regra trocada com o site aberto muda as frases e os exemplos", async ({ page }) => {
  await abrir(page, "/"); await expect(page.locator("#empresas")).toContainText("Paga antes, com saldo,"); await expect(page.locator("#trabalhar")).toContainText("Reposição de gôndola");
  await publicarRegras(page, { BILLING: true, COURSES: false, HOURS_MAX: 3, MIN_RATING: [0], ROLES: ROLES.map((r) => ({ ...r, training: false, ...(r.id === "reposicao" && { name: "Gôndola", rate: 30 }) })) });
  await expect(page.locator("#empresas")).toContainText("Paga por fatura, ou antes, com saldo,"); await expect(page.locator("#empresas")).toContainText("14h às 17h");
  const card = page.getByRole("group", { name: "Exemplo de reserva" }); await expect(card).toContainText("Gôndola"); await expect(card).toContainText("Terça, 14h às 17h"); await expect(card).toContainText(/R\$\s*90,00/);
  await expect(page.getByText("Requisitos por missão")).toHaveCount(0); await expect(page.getByText("Algumas pedem um treinamento")).toHaveCount(0); expect(await sobrando(page)).toEqual({});
});
for (const [nome, config] of [["vazio", { contatos: { whatsapp: "", telefone: "", email: "", horario: "", endereco: "", redes: [] }, empresa: { rodape: "" } }], ["comum", {}], ["extremo", CHEIO]]) test(`site ${nome}: cabe em todas as larguras, sem linha vazia`, async ({ page }) => {
  test.slow(); await com(page, config); if (nome === "extremo") { await publicarRegras(page, { ROLES: LONGAS }); await expect(page.locator("#funcoes")).toContainText("Função criada pela equipe"); await expect(page.locator("footer")).toContainText("Avenida Brigadeiro"); }
  expect(await page.locator("main p, main dd, main dl, footer p, nav a").evaluateAll((l) => l.filter((e) => e.checkVisibility() && !e.textContent.trim() && !e.querySelector("svg, i, b")).map((e) => e.outerHTML.slice(0, 90)))).toEqual([]);
  expect(await sobrando(page)).toEqual({}); await page.setViewportSize({ width: 390, height: 900 }); await reagiu(page); await parada(page); 
  const fora = (alvo, dentro) => alvo.evaluate((el, d) => { const r = document.createRange(); r.selectNodeContents(el); return r.getBoundingClientRect().right > el.closest(d).getBoundingClientRect().right + 1; }, dentro);
  expect(await fora(page.locator('#funcoes [aria-pressed="true"] > span'), "li"), "função escolhida dentro da coluna").toBe(false); expect(await fora(page.locator('[class*="SiteDevices_role"] b'), '[class*="SiteDevices_now"]'), "valor dentro do cartão").toBe(false);
  await fotografar(page, `site ${nome}`, { temas: ["claro"], altura: 40000 });
});
test("o ano do rodapé é o do relógio", async ({ page }) => {
  await page.clock.setFixedTime(new Date("2031-03-05T12:00:00-03:00")); await abrir(page, "/"); await expect(page.locator("footer")).toContainText("© 2031 Ponto União");
});
test("sem ser minuta, o aviso some e o texto pode ir para a busca", async ({ page }) => {
  await abrir(page, "/termos"); await expect(page.getByText("Minuta para revisão.")).toBeVisible(); await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
  await com(page, { legal: { minuta: false } }, "/termos"); await expect(page.getByText("Minuta para revisão.")).toHaveCount(0);
});
test("seguro sem SAMU na lista abre com o telefone que houver", async ({ page }) => {
  await guardar(page, { local: { "ponto.config": { suporte: { emergencia: [{ id: "bombeiros", name: "Bombeiros", text: "Fogo ou resgate", number: "193" }] } } } }); await abrir(page, "/autonomo/perfil");
  await page.getByRole("button", { name: /seguro/i }).filter({ visible: true }).first().click(); const folha = page.getByRole("dialog"); await expect(folha).toContainText("ligue 193");
  await expect(folha.getByRole("link", { name: "Ligar para Bombeiros, 193" })).toHaveAttribute("href", "tel:193"); await expect(folha).not.toContainText("a definir");
});

test("como instalar: abre no filme do aparelho de quem visita, anda até o fim e cada passo leva o filme até ele", async ({ browser }) => {
  const UA = { iPhone: "Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Mobile/15E148 Safari/604.1", Android: "Mozilla/5.0 (Linux; Android 16; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0 Mobile Safari/537.36", Computador: undefined };
  await Promise.all(Object.entries(UA).map(async ([nome, userAgent]) => {
    const c = await browser.newContext({ ...(userAgent && { userAgent }), reducedMotion: "no-preference" }), p = await c.newPage(); await p.goto("/"); const s = p.locator("#como-instalar");
    await expect(s.getByRole("button", { name: nome, exact: true })).toHaveAttribute("aria-pressed", "true");
    await s.locator("[data-screen]").scrollIntoViewIfNeeded(); await expect(s.getByRole("button", { name: "Ver de novo" })).toBeVisible({ timeout: 30000 });
    await s.getByRole("listitem").first().getByRole("button").click(); await expect(s.locator("[aria-current=step]")).toHaveCount(1); await expect(s.getByRole("button", { name: "Assistir" })).toBeVisible();
    await c.close();
  }));
});
