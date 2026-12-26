/** As folhas do dia a dia e do dinheiro do admin, com dados comuns e no limite, em todas as larguras. As listas estão em volumes.spec.js. */
import { defeitos } from "../apoio/defeitos.js";
import { fotografar } from "../apoio/fotos.js";
import { abrir, comTema, expect, guardar, largura, noAdmin, test } from "../apoio/tela.js";
import { QUEBRADO } from "../apoio/volumes.js";

/** rota com o item aberto, e o botão do passo seguinte, se houver. O item 0 de "muitos" traz o maior valor de cada fila. */
const FOLHAS = [
  ["/admin/pix?abrir=pix-0", "Marcar como feito"], ["/admin/pix?aba=falharam&abrir=", ""], ["/admin/recargas?abrir=recargas-0", "O dinheiro chegou"], ["/admin/recargas?abrir=recargas-0", "Não chegou"],
  ["/admin/saldos?abrir=u0", "Pôr saldo"], ["/admin/faturas?abrir=faturasVencidas-0", "Bloquear empresa agora"], ["/admin/faturas?abrir=faturasVencidas-0", "Anotar nota fiscal"], ["/admin/retidos?abrir=retidos-0", "Descontar uma parte"], ["/admin/contestacoes?abrir=contestacoes-0", "Tem razão, pagar a diferença"],
  ["/admin/cadastros?abrir=cadastros-0", "Abrir documentos"], ["/admin/documentos?abrir=documentos-0", "Abrir documento"], ["/admin/verificacao?abrir=alertas-0", "Abrir documento"], ["/admin/verificacao?aba=gestores&abrir=vinculos-0", ""],
  ["/admin/missoes/decidir?abrir=horas-0", "Outro horário"], ["/admin/missoes/decidir?abrir=negadas-0", "Conta como falta"], ["/admin/missoes/decidir?abrir=suspensoes-0", ""], ["/admin/suporte?abrir=suporte-0", ""], ["/admin/notas?abrir=avaliacoes-0", "Retirar a nota"], ["/admin/camisetas?abrir=camisetas-0", ""],
].filter(([r]) => !r.endsWith("abrir="));
for (const [rota, passo] of FOLHAS) for (const volume of /suspensoes-0|avaliacoes-0/.test(rota) ? ["muitos"] : ["comum", "muitos"]) test(`folha ${rota.split("?")[0]} ${rota.split("abrir=")[1]}${passo && `, ${passo}`}, ${volume}: cabe em todas as larguras`, async ({ page }) => {
  await comTema(page, "claro"); await noAdmin(page); await guardar(page, { local: { "ajustes.admin": { volume } } }); await abrir(page, rota); const folha = page.getByRole("dialog"); await expect(folha).toBeVisible();
  const ruins = {}, medir = async (nome) => { for (const w of [320, 390, 768, 1024, 1470, 2560]) { await largura(page, w); const a = await page.evaluate(defeitos); if (a.length) ruins[`${nome} ${w}`] = a; } expect.soft(await folha.innerText()).not.toMatch(QUEBRADO); await fotografar(page, `folha ${rota} ${passo} ${volume} ${nome}`); };
  await medir("detalhe"); if (passo) { await folha.getByRole("button", passo === "Bloquear empresa agora" ? { name: /^(Bloquear empresa agora|Manter bloqueada)/ } : { name: passo, exact: true }).first().click(); await medir("passo"); }
  expect(ruins).toEqual({});
});
