/** A Comunidade ligada pela equipe, com a API de verdade. Fica em arquivo próprio: ligar muda a versão das regras de todo mundo. FRENTE=f2 node test/ligado.mjs ligado/autonomo-comunidade.spec.js */
import { entrar, expect, pedir, test } from "../apoio/ligado.js";
import { abrir, botao, ve } from "../apoio/gestos.js";
import { cabe } from "../apoio/tela.js";

const folha = (page) => page.getByRole("dialog").last(), TELA = "/autonomo/comunidade";
async function foi(page, metodo, caminho, gesto) {
  const r = page.waitForResponse((x) => caminho.test(new URL(x.url()).pathname) && x.request().method() === metodo, { timeout: 30_000 });
  await gesto(); const x = await r; expect(x.status(), `${metodo} ${x.url()} ${await x.text().catch(() => "")}`.slice(0, 500)).toBeLessThan(300); return x.json().catch(() => null);
}
const foto = (page, nome) => process.env.FOTOS && page.screenshot({ path: `${process.env.FOTOS}/f2-comunidade-${nome}.png` });

test("entra, publica, comenta, dá ponto, denuncia, bloqueia, desbloqueia, contesta a decisão, apaga, sai e manda dica", async ({ page, browser }) => {
  test.setTimeout(300_000);
  const outra = await browser.newContext({ baseURL: test.info().project.use.baseURL }), adm = await outra.newPage(); await entrar(adm, "admin@exemplo.com");
  const { versao: base } = (await pedir(adm, "GET", "/equipe/regras", undefined, "admin")).corpo, ligou = await pedir(adm, "POST", "/equipe/regras", { base, valores: { COMUNIDADE_LIGADA: true }, motivo: "Teste ligado.", senha: "senha-de-teste-1" }, "admin"); expect(ligou.status, JSON.stringify(ligou.corpo)).toBeLessThan(300);
  await entrar(page, "dia-faz@exemplo.com"); await page.goto(TELA); await expect(page.locator("main")).toContainText("Comunidade", { timeout: 60_000 }); await foto(page, "antes");
  await page.getByRole("button", { name: /Escolher o que mostrar|Voltar à Comunidade/ }).first().click(); await foi(page, "PUT", /comunidade\/eu$/, () => folha(page).getByRole("button", { name: "Entrar na Comunidade" }).click());
  await expect(page.getByText("Seu perfil").first()).toBeVisible();
  await page.getByRole("button", { name: /Conte alguma coisa/ }).click(); await folha(page).getByLabel("O que você quer contar?").fill("Cheguei cedo e deu tudo certo hoje.");
  const minha = await foi(page, "POST", /comunidade\/publicacoes$/, () => folha(page).getByRole("button", { name: "Publicar" }).click()); await expect(folha(page)).toHaveCount(0); await expect(page.getByText("Cheguei cedo e deu tudo certo hoje.").first()).toBeVisible(); await foto(page, "publicou");
  const texto = await page.locator("body").innerText(); expect(texto).not.toMatch(/undefined|Demonstração|de exemplo|Seu Neto/); await cabe(page);
  // A publicação de outra pessoa, aprovada pela equipe: ponto, comentário e bloqueio.
  const fila = (await pedir(adm, "GET", "/equipe/comunidade/fila?filtro=analise", undefined, "admin")).corpo; for (const i of fila.itens) await pedir(adm, "POST", `/equipe/comunidade/itens/${i.id}/decisao`, { decisao: "publicar" }, "admin");
  await page.reload(); const dela = page.getByRole("article").filter({ hasText: "caminho melhor até o Centro" }); await expect(dela).toBeVisible({ timeout: 60_000 });
  await foi(page, "PUT", /itens\/.*\/ponto$/, () => dela.getByRole("button", { name: /^Dar um ponto/ }).click());
  await dela.getByRole("button", { name: /comentári|Comentar/ }).click(); await folha(page).getByLabel("Seu comentário").fill("Vou pela rua de trás."); await foi(page, "POST", /comentarios$/, () => folha(page).getByRole("button", { name: "Comentar" }).click()); await foto(page, "conversa");
  await folha(page).getByRole("button", { name: "Fechar" }).click(); await dela.getByRole("button", { name: /^Opções/ }).first().click(); await botao(folha(page), "Denunciar", true).click(); await folha(page).locator("label").filter({ has: page.locator("input[name=motivo]") }).first().click(); await foi(page, "POST", /comunidade\/denuncias$/, () => botao(folha(page), "Enviar denúncia").click()); await expect(folha(page)).toHaveCount(0);
  await dela.getByRole("button", { name: /^Opções/ }).first().click(); await foi(page, "PUT", /bloqueio$/, () => folha(page).getByRole("button", { name: /^Bloquear/ }).click()); await expect(dela).toHaveCount(0);
  await page.getByRole("button", { name: /^Pessoas bloqueadas/ }).click(); await foi(page, "DELETE", /bloqueio$/, () => folha(page).getByRole("button", { name: "Desbloquear" }).click()); await folha(page).getByRole("button", { name: "Fechar" }).click(); await expect(dela).toHaveCount(1);
  // A equipe tira a minha publicação: vejo o motivo, peço para olhar de novo e apago.
  const tirou = await pedir(adm, "POST", `/equipe/comunidade/itens/${minha.id}/decisao`, { decisao: "retirar", motivo: "Fala de um caso particular da loja." }, "admin"); expect(tirou.status, JSON.stringify(tirou.corpo)).toBeLessThan(300);
  await page.reload(); await expect(ve(page.getByText(/Motivo: Fala de um caso particular/))).toBeVisible({ timeout: 60_000 }); await botao(page, "Pedir para olhar de novo").click(); await folha(page).locator("textarea").fill("Não falei o nome de ninguém."); await foi(page, "POST", /comunidade\/contestacoes$/, () => botao(folha(page), "Enviar", true).click());
  await page.reload(); await expect(ve(page.getByText(/Você pediu para a equipe olhar de novo/))).toBeVisible({ timeout: 60_000 }); await botao(page, "Apagar", true).click(); await foi(page, "DELETE", /comunidade\/itens\//, () => botao(folha(page), "Apagar", true).click()); await page.reload(); await expect(ve(page.getByText("Seu perfil"))).toBeVisible({ timeout: 60_000 }); await expect(page.getByText("Cheguei cedo e deu tudo certo hoje.")).toHaveCount(0);
  await page.getByRole("button", { name: "Sair da Comunidade" }).click(); await foi(page, "DELETE", /comunidade\/eu$/, () => folha(page).getByRole("button", { name: "Sair" }).click()); await expect(page.getByRole("button", { name: "Voltar à Comunidade" })).toBeVisible();
  // Dicas: sugere, retira e reage; a reação continua depois de recarregar.
  await abrir(page, "/comunidade?aba=dicas"); await ve(page.getByRole("textbox", { name: "Conte o que funciona para você" })).fill("Levo água e um lanche leve."); await foi(page, "POST", /comunidade\/dicas$/, () => botao(page, "Sugerir dica").click()); await page.reload(); await expect(ve(page.getByText("Levo água e um lanche leve."))).toBeVisible({ timeout: 60_000 }); await foi(page, "DELETE", /comunidade\/dicas\//, () => botao(page, /^Retirar/).click());
  const reacao = ve(page.getByRole("group", { name: /^Sua reação a/ }).getByRole("button")); await foi(page, "PUT", /reacao$/, () => reacao.click()); await page.reload(); await expect(reacao).toHaveAttribute("aria-pressed", "true", { timeout: 60_000 });
  await outra.close();
});
