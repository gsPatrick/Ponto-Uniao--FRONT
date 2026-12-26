/** Entrar, criar conta, cadastro completo e convite: vazios com os erros à vista, comuns e com o máximo que cada campo aceita, de 320 a 2560 px, claro e escuro. */
import { defeitos } from "../apoio/defeitos.js";
import { fotografar } from "../apoio/fotos.js";
import { irPara } from "../apoio/ir.mjs";
import { abrir, comTema, conferirTema, expect, guardar, largura, test } from "../apoio/tela.js";
import { QUEBRADO, texto } from "../apoio/volumes.js";

const LARGURAS = [320, 390, 768, 1024, 1470, 2560], TEMAS = ["claro", "escuro"], VOLUMES = ["vazio", "comum", "extremo"];
const LONGO = `Ana ${"Albuquerquedemendonça ".repeat(8)}`.slice(0, 80).trim(), EMAIL = `${"nome.muito.comprido".repeat(3).slice(0, 60)}@exemplo.com`;
async function conferir(page, nome, tema) {
  const ruins = {}; expect.soft(await page.locator("body").innerText(), nome).not.toMatch(QUEBRADO);
  for (const w of LARGURAS) { await largura(page, w); const achados = await page.evaluate(defeitos); if (achados.length) ruins[w] = achados; }
  await fotografar(page, `acesso ${nome}`, { temas: [tema] }); expect.soft(ruins, nome).toEqual({}); await largura(page, 390);
}
/** A tela de aprovado não tem título, por desenho: a frase e o botão são a prova de que abriu. */
const verSituacao = async (page, tela, status) => { if (status !== "aprovado") return abrir(page, tela); await irPara(page, tela); await expect(page.getByRole("button", { name: "Abrir minha área" })).toBeVisible({ timeout: 45_000 }); };
const enviar = (page, nome) => page.getByRole("button", { name: nome, exact: true }).last().click();

for (const tema of TEMAS) for (const volume of VOLUMES) test(`entrar, criar conta, código e senha nova, ${volume}, ${tema}`, async ({ page }) => {
  test.setTimeout(300_000); await comTema(page, tema); const mail = volume === "extremo" ? EMAIL : "ana@exemplo.com", senha = volume === "extremo" ? texto(72) : "senha-de-teste-1";
  await abrir(page, "/entrar"); await conferirTema(page, tema); await conferir(page, `inicio ${volume} ${tema}`, tema);
  await abrir(page, "/entrar?etapa=entrar"); if (volume !== "vazio") { await page.getByLabel("E-mail").fill(mail); await page.getByLabel("Senha", { exact: true }).fill(senha); } else await enviar(page, "Entrar"); await conferir(page, `entrar ${volume} ${tema}`, tema);
  for (const tipo of ["autonomo", "empresa"]) {
    await abrir(page, `/entrar?etapa=cadastro${tipo === "empresa" ? "&tipo=empresa" : ""}`);
    if (volume === "vazio") await enviar(page, "Criar conta");
    else { await page.getByLabel(tipo === "empresa" ? "Nome da empresa" : "Seu nome").fill(volume === "extremo" ? LONGO.slice(0, tipo === "empresa" ? 40 : 80) : tipo === "empresa" ? "Mercado Modelo" : "Ana Souza"); await page.getByLabel(tipo === "empresa" ? "CNPJ" : "CPF").fill(volume === "extremo" ? (tipo === "empresa" ? "12.ABC.345/01DE-35" : "390.533.447-05") : tipo === "empresa" ? "11.444" : "529.982.247-25"); await page.locator("#new-email").fill(mail); await page.locator("#new-password").fill(senha); }
    await conferir(page, `criar ${tipo} ${volume} ${tema}`, tema);
  }
  await abrir(page, "/entrar?etapa=esqueci"); if (volume === "vazio") { await enviar(page, "Enviar código"); await conferir(page, `esqueci ${volume} ${tema}`, tema); return; }
  await page.getByLabel("E-mail da conta").fill(mail); await conferir(page, `esqueci ${volume} ${tema}`, tema); await enviar(page, "Enviar código"); await expect(page.getByRole("heading", { name: "Digite o código" })).toBeVisible();
  await page.locator("form input").first().pressSequentially(volume === "extremo" ? "000000" : "12"); if (volume === "extremo") await expect(page.getByText("Este código não vale mais. Peça outro.")).toBeVisible(); await conferir(page, `codigo ${volume} ${tema}`, tema);
  await page.locator("form input").first().fill(""); await page.locator("form input").first().pressSequentially("123456"); await expect(page.getByRole("heading", { name: "Crie outra senha" })).toBeVisible(); await page.getByLabel("Nova senha").fill(senha); await page.getByLabel("Repita a senha").fill(volume === "extremo" ? "outra" : senha); await page.getByRole("heading", { name: "Crie outra senha" }).click(); await conferir(page, `nova ${volume} ${tema}`, tema);
});

const EM = "2026-12-08T10:00:00-03:00", LUGAR = { cep: "01001-000", rua: "Praça da Sé", numero: "1", bairro: "Sé", cidade: "São Paulo", uf: "SP", cepVisto: "01001-000", cepLido: true }, LONGE = { ...LUGAR, rua: texto(120), numero: "12345-ABCDEF", complemento: texto(60), bairro: texto(80), cidade: texto(80), cepLido: false };
const todos = (...p) => Object.fromEntries(p.map((x) => [x, { papel: x, em: EM }]));
const CASOS = {
  autonomo: { chave: "ponto.cadastro", tela: "/cadastro", etapas: ["dados", "endereco", "documento", "selfie", "trabalho", "recebimento", "revisao"], base: { email: "ana@exemplo.com", cpf: "•••.982.247-••" },
    comum: { nome: "Ana Souza", nascimento: "10/05/1995", celular: "(11) 90000-0000", mae: "Maria Souza", ...LUGAR, arquivos: todos("frente", "verso", "selfie") },
    extremo: { email: EMAIL, nome: LONGO, nascimento: "10/05/1995", celular: "(11) 90000-0000", mae: LONGO, contatoNome: texto(50), contatoTelefone: "(11) 90000-0000", ...LONGE, pixTipo: "email", pixEmail: EMAIL, dias: ["0", "1", "2", "3", "4", "5"], arquivos: todos("frente", "verso", "selfie") }, muitos: { verso: texto(300), selfie: texto(300), dados: texto(300), endereco: texto(300), recebimento: texto(300) } },
  empresa: { chave: "ponto.cadastro.empresa", tela: "/cadastro/empresa", etapas: ["empresa", "responsavel", "documentos", "unidade", "equipe", "cobranca", "revisao"], base: { email: "loja@exemplo.com", cnpj: "12.ABC.345/01DE-35", razao: "Mercado Modelo Ltda." },
    comum: { nome: "Mercado Modelo", segmento: "mercado", telefone: "(11) 3000-0000", respNome: "Sônia Prates", respCpf: "•••.982.247-••", respCelular: "(11) 90000-0000", unidade: "Centro", ...LUGAR, arquivos: todos("contrato", "frente", "verso") },
    extremo: { email: EMAIL, razao: texto(160), atividade: texto(200), nome: LONGO.slice(0, 40), segmento: "mercado", telefone: "(11) 3000-0000", respNome: LONGO, respCpf: "•••.982.247-••", respCelular: "(11) 90000-0000", vinculo: "procurador", unidade: "Unidadedobairromaislonge", chegada: texto(140), ...LONGE, gestores: Array.from({ length: 30 }, (_, i) => ({ id: `g${i}`, nome: texto(50), email: `${i}.${EMAIL}`, papel: "gerente", unidade: "", convite: true })), emailFatura: EMAIL, limite: "20000", arquivos: todos("contrato", "frente", "verso", "procuracao") }, muitos: { contrato: texto(300), frente: texto(300), empresa: texto(300), responsavel: texto(300), unidade: texto(300) } },
};
for (const [area, c] of Object.entries(CASOS)) for (const tema of TEMAS) for (const volume of VOLUMES) test(`cadastro ${area}, ${volume}, ${tema}: as sete etapas e o que vem depois de enviar`, async ({ page }) => {
  test.setTimeout(420_000); await comTema(page, tema);
  const dados = { ...c.base, max: 6, status: "dados", ...(volume !== "vazio" && c[volume]) }, por = (extra) => page.evaluate(([k, v]) => sessionStorage.setItem(k, JSON.stringify(v)), [c.chave, { ...dados, ...extra }]);
  await guardar(page, { sessao: { [c.chave]: dados } });
  for (const etapa of c.etapas) {
    await abrir(page, `${c.tela}?etapa=${etapa}`); await conferirTema(page, tema);
    if (volume === "vazio") { await page.getByRole("button", { name: etapa === "revisao" ? "Enviar cadastro" : "Continuar" }).click(); if (!new URL(page.url()).searchParams.get("etapa")?.startsWith(etapa)) await abrir(page, `${c.tela}?etapa=${etapa}`); }
    await conferir(page, `${area} ${etapa} ${volume} ${tema}`, tema);
  }
  const longo = volume === "extremo" ? texto(500) : "";
  for (const extra of [{ status: "analise", enviadoEm: EM }, { status: "corrigir", motivo: longo, motivos: volume === "extremo" ? c.muitos : {}, corrigir: volume === "vazio" ? [Object.keys(c.muitos)[0]] : Object.keys(c.muitos), decididoEm: EM }, { status: "recusado", motivo: longo }, { status: "aprovado" }]) {
    await por(extra); await verSituacao(page, c.tela, extra.status); await conferir(page, `${area} ${extra.status} ${volume} ${tema}`, tema);
  }
});
/** Dentro do aplicativo do autônomo: as mesmas peças em outro endereço, com a marca que não leva ao site. */
for (const tema of TEMAS) for (const volume of VOLUMES) test(`aplicativo do autônomo, ${volume}, ${tema}: entrada e cadastro`, async ({ page }) => {
  test.setTimeout(420_000); await comTema(page, tema); const c = CASOS.autonomo, mail = volume === "extremo" ? EMAIL : "ana@exemplo.com";
  await abrir(page, "/autonomo/entrar"); await conferirTema(page, tema); await expect(page.locator('a[href="/"]').filter({ visible: true })).toHaveCount(0); await conferir(page, `app inicio ${volume} ${tema}`, tema);
  for (const [etapa, botao] of [["entrar", "Entrar"], ["cadastro", "Criar conta"], ["esqueci", "Enviar código"]]) {
    await abrir(page, `/autonomo/entrar?etapa=${etapa}`);
    if (volume === "vazio") await enviar(page, botao); else await page.locator("input[type=email]").first().fill(mail);
    await conferir(page, `app ${etapa} ${volume} ${tema}`, tema);
  }
  const dados = { ...c.base, max: 6, status: "dados", ...(volume !== "vazio" && c[volume]) };
  await page.evaluate(([k, v]) => sessionStorage.setItem(k, JSON.stringify(v)), [c.chave, dados]);
  for (const etapa of c.etapas) { await abrir(page, `/autonomo/cadastro?etapa=${etapa}`); await conferir(page, `app cadastro ${etapa} ${volume} ${tema}`, tema); }
  for (const extra of [{ status: "analise", enviadoEm: EM }, { status: "corrigir", corrigir: Object.keys(c.muitos), motivos: {}, decididoEm: EM }, { status: "recusado" }, { status: "aprovado" }]) {
    await page.evaluate(([k, v]) => sessionStorage.setItem(k, JSON.stringify(v)), [c.chave, { ...dados, ...extra }]); await verSituacao(page, "/autonomo/cadastro", extra.status); await conferir(page, `app cadastro ${extra.status} ${volume} ${tema}`, tema);
  }
});
for (const tema of TEMAS) for (const volume of VOLUMES) test(`convite, ${volume}, ${tema}: aberto e cada situação`, async ({ page }) => {
  test.setTimeout(240_000); await comTema(page, tema); const grande = volume === "extremo", convite = (extra) => ({ id: "g5", nome: "", email: grande ? EMAIL : "novo@exemplo.com", papel: "gerente", unidade: grande ? "u1" : "", convite: true, ...extra });
  const DONO = { id: "g1", nome: "Sônia Prates", email: "sonia@exemplo.com", papel: "dono", unidade: "" };
  await guardar(page, { local: { "ajustes.empresa": { ...(grande && { nome: LONGO.slice(0, 40), unidades: [{ id: "u1", nome: "Unidadedobairromaislonge", endereco: "", chegada: "" }] }), gestores: [DONO, convite()] } } });
  await abrir(page, "/convite?g=g5"); await conferirTema(page, tema); const nome = page.getByLabel("Seu nome"); await expect(nome).toBeVisible();
  if (volume === "vazio") await enviar(page, "Aceitar e entrar"); else { await nome.fill(grande ? LONGO.slice(0, 50) : "Bruno Lima"); await page.getByLabel("Crie uma senha").fill(grande ? texto(72) : "senha-de-teste-1"); }
  await conferir(page, `convite ${volume} ${tema}`, tema); await abrir(page, "/convite?g=nao-existe"); await conferir(page, `convite fechado ${volume} ${tema}`, tema);
});
