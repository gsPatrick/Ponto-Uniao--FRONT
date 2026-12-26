/** 25/12/2026. O limite do mês e os dados de cobrança chegavam a quem não cuida do dinheiro; e quatro frases não seguiam a regra da taxa nem a do aviso de vaga. */
import { defeitos } from "../apoio/defeitos.js";
import { fotografar } from "../apoio/fotos.js";
import { abrir, comDados, comTema, expect, guardar, largura, parada, publicarRegras, test } from "../apoio/tela.js";
import { comVolume, QUEBRADO } from "../apoio/volumes.js";

const TELAS = ["/empresa", "/empresa/missoes", "/empresa/nova", "/empresa/faturas", "/empresa/faturas?aba=gastos", "/empresa/faturas?aba=estornos", "/empresa/conta", "/empresa/conta?aba=unidades", "/empresa/conta?aba=gestores", "/empresa/conta?aba=pessoas", "/empresa/conta?aba=cobranca", "/empresa/documentos", "/empresa/configuracoes", "/empresa/configuracoes?topico=avisos"];
const FORA = ["limite", "emailFatura", "pagamento", "pedido", "separar"];
/** Entra com o papel. sem: os campos que a API não manda para ele. */
async function como(page, papel, unidade, sem = [], mais = {}) {
  await page.evaluate(([p, u, s, m]) => {
    const a = JSON.parse(localStorage.getItem("ajustes.empresa") || "{}");
    const dono = { id: "g1", nome: "Sônia Prates", email: "sonia@exemplo.com", papel: "dono", unidade: "" };
    Object.assign(a, { quem: "g9", gestores: [dono, { id: "g8", nome: "Bia Só da Outra", email: "bia@exemplo.com", papel: "financeiro", unidade: "Centro" }, { id: "g9", nome: "Rui Tavares", email: "rui@exemplo.com", papel: p, unidade: u }], ...m }, Object.fromEntries(s.map((k) => [k, null])));
    localStorage.setItem("ajustes.empresa", JSON.stringify(a));
  }, [papel, unidade, sem, mais]);
}
const lido = (page) => page.evaluate(() => document.body.innerText);
const LIMITE = /limite (do mês|por mês)|do limite|e limite/i;
for (const [papel, unidade, sem, vê] of [["gerente", "", FORA, false], ["gerente", "Vila Nova", FORA, false], ["financeiro", "", [], true], ["financeiro", "Vila Nova", ["limite"], false]])
  for (const fatura of [false, true]) test(`${papel}, ${unidade || "empresa toda"}, fatura ${fatura ? "ligada" : "desligada"}: as telas abrem sem os dados que não chegam, e o limite só aparece a quem pode`, async ({ page }) => {
    test.setTimeout(240_000);
    await abrir(page, "/empresa"); await como(page, papel, unidade, sem, fatura ? { modo: "fatura" } : {}); if (fatura) await publicarRegras(page, { BILLING: true });
    let achou = false;
    for (const tela of TELAS) {
      await abrir(page, tela); await parada(page); const t = await lido(page);
      expect(t, tela).not.toMatch(QUEBRADO); expect(await page.evaluate(defeitos), tela).toEqual([]);
      if (vê) achou ||= LIMITE.test(t); else expect(t, tela).not.toMatch(LIMITE);
      if (papel === "gerente") expect(t, tela).not.toContain("financeiro@exemplo.com");
    }
    if (vê) expect(achou).toBe(true);
  });

test("financeiro de uma unidade lê a cobrança da empresa e não muda nada; o da empresa toda muda", async ({ page }) => {
  await abrir(page, "/empresa"); await publicarRegras(page, { BILLING: true });
  for (const [unidade, muda] of [["Vila Nova", false], ["", true]]) {
    await como(page, "financeiro", unidade, unidade ? ["limite"] : [], { modo: "fatura", emailFatura: "contas@exemplo.com", limite: "2000" }); await abrir(page, "/empresa/conta?aba=cobranca");
    await expect(page.getByText("contas@exemplo.com").first()).toBeVisible(); await expect(page.getByText("Baixar").first()).toBeVisible();
    await expect(page.getByRole("group", { name: "Como você paga" })).toHaveCount(muda ? 1 : 0); await expect(page.getByText("Como a empresa paga")).toHaveCount(muda ? 0 : 1);
    await expect(page.locator("main").getByRole("switch")).toHaveCount(muda ? 1 : 0); await expect(page.getByText(/valem para a empresa inteira\. Quer mudar algo\? Peça a Sônia Prates\./)).toHaveCount(muda ? 0 : 1);
    expect(await lido(page)).not.toMatch(/ainda ser(á|ão) definid/); // 25/12/2026: a tela dizia que as regras ainda seriam definidas
    for (const w of [320, 768, 1470, 2560]) { await largura(page, w); expect(await page.evaluate(defeitos), `${w}`).toEqual([]); }
    await fotografar(page, `cobranca ${unidade || "empresa toda"}`);
  }
});
const rascunho = (dias) => ({ "empresa.rascunho": { roleId: "caixa", unit: "Vila Nova", start: 14, hours: 4, seats: 3, days: dias } });
const LONGO = "Maximiliana Vasconcelos de Albuquerque Cavalcanti Figueiredo";
for (const [papel, unidade] of [["gerente", ""], ["gerente", "Vila Nova"], ["dono", ""]]) for (const tema of ["claro", "escuro"])
  test(`publicar acima do limite, ${papel} ${unidade || "da empresa toda"}, ${tema}`, async ({ page }) => {
    await comTema(page, tema); await guardar(page, { sessao: rascunho(["2026-12-16", "2026-12-17"]) }); await abrir(page, "/empresa");
    await como(page, papel, unidade, [], { limite: "1000" }); await abrir(page, "/empresa/nova");
    const aviso = page.locator("aside p").filter({ hasText: "o mês pode passar" }); await expect(aviso).toBeVisible();
    if (papel === "dono") await expect(aviso).toHaveText(/^Com elas, o mês pode passar R\$\s[\d.,]+ do limite da empresa\.$/);
    else await expect(aviso).toHaveText("Com elas, o mês pode passar do limite da empresa. Para mudar o limite, peça a Sônia Prates.");
    if (process.env.CAPTURAS) await page.locator('aside[aria-label="Resumo"] > div').first().screenshot({ path: `${process.env.CAPTURAS}/limite-${papel}-${unidade ? "uma" : "toda"}-${tema}.png` });
    await fotografar(page, `publicar ${papel} ${unidade || "toda"} ${tema}`, { temas: [tema] });
    await page.evaluate((n) => { const a = JSON.parse(localStorage.getItem("ajustes.empresa")); a.gestores[0].nome = n; localStorage.setItem("ajustes.empresa", JSON.stringify(a)); }, LONGO); await page.reload(); await expect(aviso).toBeVisible();
    for (const w of [320, 768, 1470, 2560]) { await largura(page, w); expect(await page.evaluate(defeitos), `${w}`).toEqual([]); }
  });
test("muitos dados: gerente e financeiro de uma unidade não veem o limite", async ({ page }) => {
  test.setTimeout(240_000); await comVolume(page, "empresa", "extremo");
  const unidade = await page.evaluate(() => JSON.parse(localStorage.getItem("ajustes.empresa")).unidades[0].id);
  for (const papel of ["gerente", "financeiro"]) { await como(page, papel, unidade, papel === "gerente" ? FORA : ["limite"]);
    for (const tela of ["/empresa", "/empresa/nova", "/empresa/faturas", "/empresa/conta?aba=cobranca"]) { await abrir(page, tela); for (const w of [320, 1470]) { await largura(page, w); expect(await page.evaluate(defeitos), `${papel} ${tela} ${w}`).toEqual([]); } expect(await lido(page), tela).not.toMatch(LIMITE); } }
});

test("aviso de vaga com a regra em 1 hora: a frase fica no singular", async ({ page }) => {
  await abrir(page, "/empresa"); await publicarRegras(page, { SEAT_WARN: 1 }); await abrir(page, "/empresa/configuracoes?topico=avisos");
  await expect(page.getByText("Quando faltar gente a menos de 1 hora.").first()).toBeVisible();
});
test("sem taxa: saldo, estornos e publicar não falam nela; com missão antiga que teve, a dúvida fica", async ({ page }) => {
  await guardar(page, { sessao: rascunho(["2026-12-16"]) }); await abrir(page, "/empresa");
  const dúvida = page.getByRole("button", { name: "E a taxa?" }), abre = (nome) => page.getByRole("button", { name: nome }).click();
  await abrir(page, "/empresa/nova"); await expect(page.locator("aside").getByText("volta para o saldo, com a taxa.")).toBeVisible();
  await publicarRegras(page, { COMPANY_FEE: 0 });
  await expect(page.locator("aside").getByText(/volta para o saldo\.$/)).toBeVisible();
  await abrir(page, "/empresa/faturas?aba=saldo"); await abre("Quando o saldo é usado?"); await expect(page.getByText("O valor de todos os lugares sai do saldo da unidade.")).toBeVisible();
  await abre("E se um lugar ficar vazio?"); await expect(page.getByText("volta para a unidade, com a taxa.")).toBeVisible();
  await abrir(page, "/empresa/faturas?aba=estornos"); await expect(dúvida).toBeVisible();
  await comDados(page, (d) => { d.company.moves = d.company.moves.map(({ fee, ...m }) => m); }); await expect(page.getByRole("button", { name: "A pessoa faltou" })).toBeVisible(); await expect(dúvida).toHaveCount(0);
  await abrir(page, "/empresa/faturas?aba=saldo"); await abre("E se um lugar ficar vazio?"); await expect(page.getByText(/volta para a unidade\.$/)).toBeVisible();
});
