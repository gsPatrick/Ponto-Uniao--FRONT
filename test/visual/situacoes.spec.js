/**
 * As situações da folha Simular, uma por uma, na tela em que cada uma aparece, com texto comum e com texto no limite do campo.
 * Quem criar uma situação em Simulate/demo.js ou CompanyBills/cases.js põe aqui também: o primeiro teste cobra.
 */
import { defeitos } from "../apoio/defeitos.js";
import { fotografar } from "../apoio/fotos.js";
import { abrir, abrirTela, comTema, expect, guardar, largura, publicarRegras, simular, test } from "../apoio/tela.js";
import { QUEBRADO, texto } from "../apoio/volumes.js";

const LARGURAS = [320, 390, 768, 1024, 1470, 2560];
const IGUAIS = (a) => ({ "Termos novos": [`/${a}`], "Documento pedido": [`/${a}`, `/${a}/documentos`], "Documento recusado": [`/${a}`, `/${a}/documentos`], "Troca recusada": [`/${a}/documentos`], "Pedido sobre dados atrasado": [`/${a}/documentos?aba=lgpd`],
  "Exclusão impedida": [`/${a}/configuracoes?topico=privacidade`], "Aplicativo antigo": [`/${a}`], "Conta desativada": [`/${a}`] });
const CASOS = {
  autonomo: {
    "Reservas suspensas": ["/autonomo", "/autonomo/pausa"], "Valor retido": ["/autonomo/ganhos"], "Conta em verificação": ["/autonomo", "/autonomo/missoes", "/autonomo/documentos", "/autonomo/perfil?aba=cursos"], "Identidade em análise": ["/autonomo", "/autonomo/missoes", "/autonomo/documentos"],
    "Check-out sem internet": ["/autonomo", "/autonomo/missoes?aba=minhas"], "Endereço não localizado": ["/autonomo/missoes"], "Presença não confirmada": ["/autonomo", "/autonomo/pausa"], "Pix a caminho": ["/autonomo", "/autonomo/ganhos"], "Pix devolvido": ["/autonomo", "/autonomo/ganhos"], "Parte de um Pix voltou": ["/autonomo", "/autonomo/ganhos"], "Ganho com desconto": ["/autonomo/ganhos?aba=extrato"], "Contestações respondidas": ["/autonomo/ganhos?aba=extrato"],
    ...Object.fromEntries(["Carteira em análise", "Carteira aceita", "Carteira recusada", "Troca da carteira recusada", "Inscrito em turmas", "Muitas turmas", "Nenhuma turma"].map((n) => [n, ["/autonomo/perfil?aba=cursos"]])),
    "Camiseta recusada": ["/autonomo/camiseta"], "Dicas respondidas": ["/autonomo/comunidade?aba=dicas"], "Publicações respondidas": ["/autonomo/comunidade"], "Comunidade cheia": ["/autonomo/comunidade"], "Comunidade vazia": ["/autonomo/comunidade"], "Avaliações respondidas": ["/autonomo/perfil?aba=reputacao"], ...IGUAIS("autonomo"),
  },
  empresa: {
    "Bloqueada pela equipe": ["/empresa", "/empresa/nova"], "Pela equipe, com fatura vencida": ["/empresa", "/empresa/faturas?aba=fatura"], "Bloqueada por fatura antiga": ["/empresa", "/empresa/faturas?aba=fatura"], Recargas: ["/empresa/faturas?aba=saldo", "/empresa/faturas?aba=estornos"], "Convite vencido": ["/empresa/conta?aba=gestores"],
    "Outro Responsável": ["/empresa/conta?aba=gestores"], "Função desligada": ["/empresa/nova"], "Pessoa que excluiu a conta": ["/empresa/missoes"], "Empresa em verificação": ["/empresa", "/empresa/nova", "/empresa/documentos"], "Procurador sem procuração": ["/empresa", "/empresa/nova", "/empresa/documentos"], "Empresa sendo encerrada": ["/empresa", "/empresa/nova", "/empresa/faturas?aba=saldo"], ...IGUAIS("empresa"),
  },
};
async function conferir(page, nome) {
  const ruins = {};
  for (const w of LARGURAS) {
    await largura(page, w);
    const achados = await page.evaluate(defeitos); if (achados.length) ruins[w] = achados;
  }
  await fotografar(page, nome); await page.setViewportSize({ width: 390, height: 844 });
  return ruins;
}
for (const [area, casos] of Object.entries(CASOS)) {
  test(`${area}: toda situação de Simular está nesta lista`, async ({ page }) => {
    await simular(page, area);
    const nomes = await page.getByRole("dialog").locator("section").first().locator("strong").allInnerTexts();
    // Um botão, e não uma chave: "Check-in esquecido" tem teste próprio em regressao/.
    expect(nomes.filter((n) => !casos[n] && !["Check-in esquecido", "Muitos dados"].includes(n))).toEqual([]);
  });
  for (const [nome, telas] of Object.entries(casos)) test(`${area}, ${nome}: cabe em todas as larguras`, async ({ page }) => {
    test.setTimeout(180_000);
    await comTema(page, "claro"); await simular(page, area, new RegExp(`^${nome}`));
    const ruins = {};
    for (const longo of [false, true]) {
      if (longo) { // o motivo que a equipe escreve, no limite do campo
        const mudou = await page.evaluate((t) => {
          let n = 0; const troca = (o) => { for (const [k, v] of Object.entries(o ?? {})) if (/^(motivo|contaMotivo|reason|resposta|texto|text)$/.test(k) && typeof v === "string" && v.length > 15) { o[k] = t; n += 1; } else if (v && typeof v === "object") troca(v); };
          for (const k of ["ponto.demo", "ajustes", "ajustes.empresa"]) { const d = JSON.parse(localStorage.getItem(k) || "null"); if (d) { troca(d); localStorage.setItem(k, JSON.stringify(d)); } }
          return n;
        }, texto(500));
        if (!mudou) break;
      }
      for (const tela of telas) { await abrir(page, tela);
        if (/turma/i.test(nome)) { const b = page.getByRole("button", { name: "Presenciais", exact: true }); await b.click(); await expect(b).toHaveAttribute("aria-pressed", "true"); }
        expect.soft(await page.locator("body").innerText(), tela).not.toMatch(QUEBRADO); const r = await conferir(page, `${tela} ${nome}${longo ? " extremo" : ""}`); if (Object.keys(r).length) ruins[`${tela}${longo ? " longo" : ""}`] = r; }
    }
    expect(ruins).toEqual({});
  });
}
test("Ajuda, emergência e termos sem nenhum contato cadastrado cabem em todas as larguras", async ({ page }) => {
  await comTema(page, "claro"); await guardar(page, { local: { "ponto.config": { contatos: { whatsappMensagem: "" }, privacidade: {} } } });
  const ruins = {};
  for (const tela of ["/", "/privacidade", "/autonomo/configuracoes?topico=ajuda", "/empresa/configuracoes?topico=ajuda", "/autonomo/documentos?aba=lgpd"]) { await abrir(page, tela); const r = await conferir(page, `${tela} sem contatos`); if (Object.keys(r).length) ruins[tela] = r; }
  expect(ruins).toEqual({});
});
for (const area of ["autonomo", "empresa"]) test(`${area}: Regras com muitas mudanças de uma vez cabe em todas as larguras`, async ({ page }) => {
  await comTema(page, "claro"); await abrirTela(page, `/${area}/regras`);
  await publicarRegras(page, { CANCEL_UNTIL: 1, CONFIRM_UNTIL: 1, BOOK_AHEAD: 1, COMPANY_FEE: 12.5, ADVANCE_FEE: 9.99, ADVANCE_DAYS: 1, UNDO_ABSENCE: 1, PAUSE_DAYS: [1], ROW_MAX: 1, EXTRA_MAX: 1, TOPUP_DAYS: 1, INVITE_DAYS: 1, CLASS_CANCEL_UNTIL: 1 });
  await page.reload(); await expect(page.locator("h1").filter({ visible: true }).first()).toBeVisible();
  expect.soft(await page.locator("body").innerText()).not.toMatch(QUEBRADO);
  expect(await conferir(page, `/${area}/regras muitas mudancas`)).toEqual({});
});
