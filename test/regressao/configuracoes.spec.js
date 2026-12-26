/** Configurações, termos e avisos: erros de 25/12/2026, da frente F (Maturacao/paridade/f-regressao.md). */
import { abrir, expect, guardar, problema, publicarRegras, simular, test } from "../apoio/tela.js";

for (const area of ["autonomo", "empresa"]) {
  // As barras e a folha de termos cobriam o aviso de atualizar.
  test(`${area}: com o aplicativo antigo, só o aviso de atualizar aparece`, async ({ page }) => {
    // As três juntas, direto nos dados: a primeira já troca a área e esconde a folha Simular.
    await guardar(page, { local: { [area === "empresa" ? "ajustes.empresa" : "ajustes"]: { appMinimo: "99.0.0", conta: "desativada", contaMotivo: "Motivo de exemplo.", aceite: "0.0" } } });
    await page.goto(`/${area}`);
    await expect(page.getByRole("heading", { name: "Atualize para continuar." })).toBeVisible();
    await expect(page.getByText("Os termos mudaram")).toHaveCount(0);
    await expect(page.getByText(/^Falta um documento/)).toHaveCount(0);
  });
  // Quem nunca abriu recebia "Os termos mudaram", porque a conta de exemplo aceitava a versão 0.1.
  test(`${area}: na primeira visita nenhuma folha cobre a tela`, async ({ page }) => {
    await abrir(page, `/${area}`);
    await expect(page.getByRole("dialog")).toHaveCount(0);
  });
  // A barra dizia "Falta um documento" mesmo com o envio recusado e o prazo vencido.
  test(`${area}: documento recusado pede para enviar de novo e diz quando o prazo terminou`, async ({ page }) => {
    await simular(page, area, /^Documento recusado/);
    await page.goto(`/${area}`);
    await expect(page.getByText(/^Envie de novo/).first()).toBeVisible();
    await expect(page.getByText(/O prazo terminou em \d{2}\/\d{2}/).first()).toBeVisible();
  });
}
// O número vinha das letras do id de exemplo: "Pedido rasado".
test("o pedido sobre dados mostra um número", async ({ page }) => {
  await simular(page, "autonomo", /^Pedido sobre dados atrasado/);
  await abrir(page, "/autonomo/documentos?aba=lgpd");
  await expect(page.getByText(/Pedido 204815/).first()).toBeVisible();
});
// O título era genérico, e a pessoa não sabia que havia outra versão.
test("se os termos mudam enquanto a pessoa lê, a tela diz que saiu outra versão", async ({ page }) => {
  await simular(page, "autonomo", /^Termos novos/);
  await page.goto("/autonomo");
  await expect(page.getByRole("heading", { name: "Os termos mudaram" })).toBeVisible();
  await problema(page, "mudou");
  await page.getByRole("button", { name: "Li e aceito" }).click();
  await expect(page.getByText("Saiu outra versão").first()).toBeVisible();
  await expect(page.getByRole("button", { name: "Ver como ficou" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Os termos mudaram" })).toBeVisible();
});
// O menu só trocava de nome depois de recarregar.
test("ligar a fatura troca Saldo por Faturas no menu, sem recarregar, e volta", async ({ page }) => {
  await abrir(page, "/empresa");
  const menu = (nome) => page.getByRole("navigation").getByRole("link", { name: nome }).filter({ visible: true }).first();
  await page.setViewportSize({ width: 1470, height: 900 });
  await expect(menu("Saldo")).toBeVisible();
  await publicarRegras(page, { BILLING: true }); await expect(menu("Faturas")).toBeVisible();
  await publicarRegras(page, { BILLING: false }); await expect(menu("Saldo")).toBeVisible();
});
// A tela "Vida" foi desligada, mas o endereço ainda abria.
test("o endereço antigo de Vida leva ao Perfil", async ({ page }) => {
  await abrir(page, "/autonomo/vida");
  await expect(page).toHaveURL(/\/autonomo\/perfil$/);
  await expect(page.getByRole("link", { name: "Vida", exact: true })).toHaveCount(0);
});
// O nome comprido deixava a última letra sozinha na outra linha.
test("nome comprido da empresa quebra em sílaba no menu", async ({ page }) => {
  await page.setViewportSize({ width: 1470, height: 900 });
  await guardar(page, { local: { "ajustes.empresa": { nome: "Supermercados Constantino" } } });
  await abrir(page, "/empresa");
  const nome = page.getByText("Supermercados Constantino").filter({ visible: true }).first();
  await expect(nome).toBeVisible();
  // Cada linha com o tanto de letras que cabe: nenhuma fica com uma letra só.
  const linhas = await nome.evaluate((el) => { const r = document.createRange(), t = document.createTreeWalker(el, NodeFilter.SHOW_TEXT).nextNode(), por = {}; for (let i = 0; i < t.length; i++) { r.setStart(t, i); r.setEnd(t, i + 1); const y = Math.round(r.getBoundingClientRect().top); por[y] = (por[y] ?? "") + t.data[i]; } return Object.values(por).map((l) => l.trim().length); });
  expect(Math.min(...linhas)).toBeGreaterThan(2);
});

// Trocar um documento aprovado abria a escolha do arquivo sem dizer que o aprovado parava de valer.
test("trocar um documento aprovado avisa antes, e dá para manter o de agora", async ({ page }) => {
  await abrir(page, "/autonomo/documentos");
  await page.getByRole("button", { name: /^Documento com foto/ }).filter({ visible: true }).first().click();
  const folha = page.getByRole("dialog");
  await folha.getByRole("button", { name: "Enviar outro" }).click();
  await expect(folha.getByRole("button", { name: "Escolher o novo arquivo" })).toBeVisible();
  await folha.getByRole("button", { name: "Manter o aprovado" }).click();
  await expect(folha.getByRole("button", { name: "Enviar outro" })).toBeVisible();
});
// Não havia como um gestor sair, e a API deixava a empresa ficar sem Responsável.
test("a única pessoa Responsável lê por que não pode deixar a empresa", async ({ page }) => {
  await abrir(page, "/empresa/configuracoes?topico=privacidade");
  await page.getByRole("button", { name: /^Deixar/ }).filter({ visible: true }).first().click();
  const folha = page.getByRole("dialog");
  await expect(folha.getByText("Agora não dá")).toBeVisible();
  await expect(folha.getByLabel(/senha/i)).toHaveCount(0);
});
// O quinto cartão dos avisos: some com a Comunidade desligada, e a última linha nunca fica com um buraco.
test("avisos da Comunidade: dá para desligar, e o cartão some com ela desligada", async ({ page }) => {
  await page.setViewportSize({ width: 1470, height: 900 }); await abrir(page, "/autonomo/configuracoes?topico=avisos");
  const chave = page.getByRole("switch", { name: /^Comunidade/ }), cartoes = page.locator("li").filter({ has: page.getByRole("switch", { name: /^(Missões perto|Lembrete da|Pagamentos|Comunidade|Novidades)/ }) });
  await expect(chave).toBeChecked(); await expect(cartoes).toHaveCount(5);
  const larguras = async () => cartoes.evaluateAll((l) => l.map((x) => Math.round(x.getBoundingClientRect().width))); const cinco = await larguras(); expect(cinco[4]).toBeGreaterThan(cinco[0] * 1.9);
  await chave.click(); await expect(chave).not.toBeChecked(); await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem("ajustes")).comunidade)).toBe(false);
  await publicarRegras(page, { COMMUNITY: false }); await expect(chave).toHaveCount(0); await expect(cartoes).toHaveCount(4);
  const quatro = await larguras(); expect(Math.max(...quatro) - Math.min(...quatro)).toBeLessThanOrEqual(1);
});
