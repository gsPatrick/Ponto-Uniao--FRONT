/**
 * Pessoas, Empresas, Cursos, Comunidade, Dicas, Registro, Sistema e Configurações com o que não esperam: node test/navegador.mjs --congelar respostas/pessoas-e-ajustes.spec.js
 * 1) cada campo vazio, enorme ou com uma situação nova, na lista e na folha; 2) cada ação recusada de todo jeito: diz o que houve, dá a saída, não perde o que foi escolhido e depois passa.
 * O estrago entra pelo que muda no exemplo, que é o formato que a tela lê com ou sem a API. O mesmo jeito de painel-dia-e-dinheiro.spec.js.
 */
import { defeitos } from "../apoio/defeitos.js";
import { marcar, topico } from "../apoio/sistema.js";
import { abrir, AGORA, cru, expect, guardar, largura, noAdmin, problema } from "../apoio/tela.js";

/** Recusa de propósito aparece no console; erro da página reprova. */
const test = cru.extend({ page: async ({ page }, usar) => {
  const erros = []; page.on("pageerror", (e) => erros.push(e.message)); page.erros = erros;
  await page.clock.install({ time: new Date(AGORA) }); await usar(page); expect(erros, "a página deu erro").toEqual([]);
} });
const SENHA = "certa1234", linhas = (page, nome) => page.getByRole("region", { name: nome }).getByRole("listitem"), folhaDe = (page) => page.getByRole("dialog").last();
const botao = (folha, name) => folha.getByRole("button", { name, exact: true });
const tela = async (page, endereco) => { await noAdmin(page); await guardar(page, { local: { "ajustes.admin": { volume: "muitos" } } }); await abrir(page, endereco); return folhaDe(page); };
const QUEBROU = /Algo saiu do lugar|undefined|NaN|\[object|Invalid Date|Application error|Unhandled|\bnull\b/;
const GRANDE = "Responsabilidade do estabelecimento, sem reconhecimento. ".repeat(11).trim(), T = "", N = 0, L = [];
/** rota, assunto e id em services/admin/store.js, e o valor neutro de cada campo; depois, os campos com lista fechada de valores, que podem ganhar um novo. */
const TELAS = [
  ["/admin/pessoas", "contas", "p11", { nome: T, foto: T, cidade: T, motivo: T, funcoes: L, missoesFeitas: N, nota: null, criadoEm: null, saidaPedidaEm: null }, ["situacao", "funcoes"]],
  ["/admin/empresas", "contas", "e0", { nome: T, cidade: T, motivo: T, tipo: T, responsavel: T, criadoEm: null }, ["situacao", "origem"]],
  ["/admin/cursos", "cursos", "turma-0", { name: T, text: T, curso: T, place: T, how: T, people: L, seats: N }, ["curso"]],
  ["/admin/cursos?aba=marcar", "cursos", "turmas-0", { name: T, text: T, place: T, people: L }, []],
  ["/admin/comunidade", "comunidade", "comunidade-0", { nome: T, rosto: T, texto: T, assunto: T, denuncias: L, contestacao: null, motivo: T }, ["assunto", "situacao"]],
  ["/admin/dicas", "comunidade", "dicas-0", { nome: T, rosto: T, texto: T, assunto: T, motivo: T }, ["assunto"]],
];
const situar = (page, assunto, id, patch) => page.evaluate(([a, i, p]) => {
  const s = JSON.parse(localStorage.getItem("ponto.admin")); s.mudou = p ? { [a]: { [i]: p } } : {};
  localStorage.setItem("ponto.admin", JSON.stringify(s)); window.dispatchEvent(new StorageEvent("storage", { key: "ponto.admin" }));
}, [assunto, id, patch]);
const olhar = async (page) => { await page.evaluate(() => new Promise((r) => { requestAnimationFrame(() => requestAnimationFrame(r)); })); return (await page.locator("body").innerText()).match(QUEBROU)?.[0] ?? page.erros.splice(0)[0] ?? ""; };
for (const [rota, assunto, id, campos, situacoes] of TELAS) test(`${rota}, ${id}: nenhum campo estranho derruba a lista nem a folha`, async ({ page }) => {
  test.setTimeout(180_000); await noAdmin(page); if (id === "dicas-0") await guardar(page, { local: { "ajustes.admin": { volume: "muitos" } } }); /* no dia comum, nenhuma dica espera */ await largura(page, 390); const junto = rota.includes("?") ? "&" : "?", ruins = [];
  const tentativas = [...Object.entries(campos).map(([k, v]) => ["vazio", k, v]), ...Object.entries(campos).filter(([, v]) => v === T).map(([k]) => ["enorme", k, /^(foto|rosto)$/.test(k) ? "/nao-existe.webp" : GRANDE]), ...situacoes.map((k) => ["situação nova", k, k === "funcoes" ? ["novidade"] : "novidade"])];
  for (const folha of [false, true]) {
    const ir = () => abrir(page, folha ? `${rota}${junto}abrir=${id}` : rota); await ir(); if (folha) await expect(page.getByRole("dialog")).toBeVisible();
    for (const [nome, k, v] of tentativas) {
      await situar(page, assunto, id, { [k]: v }); let erro = await olhar(page); if (!erro && nome === "enorme") erro = (await page.evaluate(defeitos)).join("; ");
      if (erro) { ruins.push(`${folha ? "folha" : "lista"}, ${k} ${nome}: ${erro}`); await situar(page, assunto, id, null); await ir(); }
    }
    await situar(page, assunto, id, null);
  }
  expect(ruins).toEqual([]);
});
test("/admin/registro: ação nova, sem nome, sem e-mail e motivo enorme não derrubam a lista nem a folha", async ({ page }) => {
  await noAdmin(page); await largura(page, 390); const linha = (i, mais) => ({ id: `z${i}`, acao: "pix.feito", quem: { id: "a1", email: "admin@exemplo.com" }, alvo: null, nome: "Ana Paiva", detalhe: {}, em: AGORA, ...mais }), ruins = [];
  for (const [i, mais] of [{ acao: "novidade.do-servidor" }, { nome: "" }, { nome: null }, { quem: { id: "a9", email: "" } }, { detalhe: { motivo: GRANDE } }, { detalhe: { motivo: null, centavos: 0 } }, { nome: GRANDE }].entries()) {
    await abrir(page, "/admin/registro"); await page.evaluate((x) => { const s = JSON.parse(localStorage.getItem("ponto.admin")); s.acoes = [x]; localStorage.setItem("ponto.admin", JSON.stringify(s)); window.dispatchEvent(new StorageEvent("storage", { key: "ponto.admin" })); }, linha(i, mais));
    const ver = async (onde) => { const erro = await olhar(page) || (await page.evaluate(defeitos)).join("; "); if (erro) ruins.push(`${onde}, ${JSON.stringify(mais).slice(0, 60)}: ${erro}`); };
    await ver("lista"); await linhas(page, "Registro da equipe").first().getByRole("button").click(); await expect(folhaDe(page)).toBeVisible(); await ver("folha");
  }
  expect(ruins).toEqual([]);
});
const GUARDADOS = [["ponto.conteudos", { valores: { "lista.motivos.falta": null }, versoes: [{ versao: 1, em: AGORA, por: "", motivo: "", mudou: [{ conteudo: "novidade", itens: [], antes: null }] }] }], ["ponto.donos", []], ["ponto.gateway", { dados: null, certificado: null, teste: null, pareceres: null }], ["ponto.regras", [{ version: 2, values: {}, mudou: [{ regra: "NOVIDADE", antes: 1, depois: 2 }], em: AGORA, por: "", motivo: "" }]]];
for (const id of ["taxas", "funcoes", "automatico", "listas", "donos", "historico"]) test(`Sistema, ${id}: lista vazia, regra e conteúdo que a tela não conhece não derrubam o tópico`, async ({ page }) => {
  await largura(page, 390); await guardar(page, { local: Object.fromEntries(GUARDADOS) }); await topico(page, id); expect(await olhar(page)).toBe(""); expect(await page.evaluate(defeitos)).toEqual([]);
});
for (const aba of ["", "conta", "seguranca", "avisos", "personalizacao", "acessibilidade"]) test(`Configurações, ${aba || "índice"}: escolha que a tela não conhece e campo nulo não derrubam`, async ({ page }) => {
  await largura(page, 390); await noAdmin(page); await guardar(page, { local: { "ajustes.admin": { nome: null, email: null, foto: null, tema: "novidade", letra: "novidade", dinheiro: null, cadastros: "novidade", vibrar: null } } }); await abrir(page, `/admin/configuracoes${aba && `?topico=${aba}`}`); expect(await olhar(page)).toBe(""); expect(await page.evaluate(defeitos)).toEqual([]);
});

/** Cada uma para um passo antes do fim e devolve o botão que confirma. */
const ACOES = {
  "ver dados": async (page) => botao(await tela(page, "/admin/pessoas?abrir=p11"), "Ver dados"),
  desativar: async (page) => { const f = await tela(page, "/admin/pessoas?abrir=p11"); await botao(f, "Desativar conta").click(); await botao(f, "A pessoa pediu").click(); return botao(f, "Desativar conta"); },
  bloquear: async (page) => { const f = await tela(page, "/admin/empresas?abrir=e0"); await botao(f, "Bloquear empresa").click(); await botao(f, "Endereço da loja em análise").click(); return botao(f, "Bloquear empresa"); },
  "devolver o saldo": async (page) => { const f = await tela(page, "/admin/empresas?abrir=e0"); await botao(f, "Já devolvi o saldo").click(); await f.getByRole("textbox", { name: "Número do comprovante" }).fill("E123"); return botao(f, "Confirmar devolução"); },
  "ver registros de acesso": async (page) => { const f = await tela(page, "/admin/pessoas?tipo=excluidas&abrir=x0"); await botao(f, "Tenho um pedido oficial").click(); await botao(f, "Ordem da Justiça").click(); await f.getByRole("textbox", { name: "Número do processo ou do ofício" }).fill("0001234"); return botao(f, "Ver registros"); },
  "criar turma": async (page) => { const f = await tela(page, "/admin/cursos"); await page.getByRole("button", { name: "Criar turma" }).click(); await f.getByRole("textbox", { name: "Nome da turma" }).fill("Turma do teste"); await botao(f, "Próximo mês").click(); await f.getByRole("button", { name: /^15\b|\b15 de/ }).first().click(); return botao(f, "Criar turma"); },
  "cancelar turma": async (page) => { const f = await tela(page, "/admin/cursos"); await linhas(page, "Lista de turmas").first().getByRole("button").click(); await botao(f, "Cancelar a turma").click(); await botao(f, "O instrutor não pode ir neste dia").click(); return botao(f, "Cancelar a turma"); },
  "marcar quem veio": async (page) => { const f = await tela(page, "/admin/cursos?aba=marcar"); await linhas(page, "Lista de turmas").first().getByRole("button").click(); await botao(f, "Marcar quem veio").click(); await botao(f, "Todas concluíram").click(); return f.getByRole("button", { name: /^Salvar \d+ marcas?/ }); },
  "tirar do ar": async (page) => { const f = await tela(page, "/admin/comunidade?tipo=denuncia"); await linhas(page, "Publicações").filter({ hasText: "Denunciada" }).first().getByRole("button").click(); await botao(f, "Tirar do ar").click(); await f.getByRole("group").getByRole("button").first().click(); return botao(f, "Tirar do ar"); },
  "publicar dica": async (page) => { const f = await tela(page, "/admin/dicas"); await linhas(page, "Dicas").first().getByRole("button").click(); await botao(f, "Publicar no mural").click(); return botao(f, "Publicar"); },
  "trocar uma regra": async (page) => { await topico(page, "taxas"); await page.getByRole("button", { name: "Aumentar: Taxa da empresa" }).click(); await marcar(page); await page.getByRole("button", { name: "Conferir", exact: true }).click(); const f = folhaDe(page); await botao(f, "Ajuste do negócio").click(); return f.getByRole("button", { name: /^Salvar/ }); },
  "tornar dono": async (page) => { await topico(page, "donos"); await page.getByRole("button", { name: "Tornar dono: financeiro@exemplo.com" }).click(); const f = folhaDe(page); await f.getByLabel("Sua senha").fill(SENHA); return botao(f, "Tornar dono"); },
};
const SAIDA = { mudou: /./, servidor: "Tentar de novo", permissao: "Você não tem permissão para isso.", limite: /Tente de novo em \d+ s/, "sem-rede": "Tentar de novo" };
for (const [nome, chegar] of Object.entries(ACOES)) test(`${nome}: recusada de todo jeito, diz o que houve e a saída, e depois passa`, async ({ page, context }) => {
  test.setTimeout(150_000); await largura(page, 390); const sim = await chegar(page), folha = folhaDe(page); await expect(sim).toBeEnabled();
  for (const [id, saida] of Object.entries(SAIDA)) {
    if (id === "sem-rede") await context.setOffline(true); else await problema(page, id);
    await sim.click(); await page.clock.runFor(1500); const aviso = folha.getByRole("alert").filter({ visible: true }).last();
    await expect(aviso, id).toContainText(saida); const texto = await aviso.innerText(); expect(texto.length, id).toBeGreaterThan(30); expect(texto).not.toMatch(QUEBROU); await expect(sim, `${id}: o botão continua ali`).toBeVisible(); expect(await page.evaluate(defeitos), id).toEqual([]);
    if (id === "sem-rede") await context.setOffline(false); else await problema(page, "");
    if (id === "limite") await page.clock.runFor(31000);
  }
  await sim.click(); await page.clock.runFor(1500); await expect(folha.getByRole("alert").filter({ hasText: /Tentar de novo|Ver como ficou/ })).toHaveCount(0);
});
