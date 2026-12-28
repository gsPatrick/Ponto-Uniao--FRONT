/** Sistema e Configurações do admin com o máximo de tudo: cada campo no limite de letras, cada lista cheia e um histórico longo. O comum está em regressao/sistema.spec.js; as outras telas do admin, em volumes.spec.js. */
import { defeitos } from "../apoio/defeitos.js";
import { fotografar } from "../apoio/fotos.js";
import { TECNICO, topico } from "../apoio/sistema.js";
import { abrirTela, comTema, expect, guardar, largura, noAdmin, publicarRegras, test } from "../apoio/tela.js";
import { QUEBRADO, texto } from "../apoio/volumes.js";

const LARGURAS = [320, 390, 768, 1024, 1470, 2560], EMENDADO = "Supercalifragilisticoespialidosoabcdefghijklmnopqrstuvwxyzab";
const nome = (i, n) => (i % 2 ? `${EMENDADO.slice(0, Math.min(n, 60) - 3)}${i}` : `${i} ${texto(n - 4)}`), cheia = (n, mais = {}, letras = 60) => Array.from({ length: n }, (_, i) => ({ id: `x${i}`, name: nome(i, letras), on: i % 5 !== 4, ...mais }));
const LISTAS = ["motivos.falta", "motivos.acertoDeHoras", "motivos.entradaNegada", "motivos.ganho", "motivos.nota", "opcoes.gastos", "opcoes.transporte", "opcoes.experiencias", "camiseta.tamanhos", "opcoes.oferece", "opcoes.segmentos", "motivos.fatura", "motivos.notaDaLoja", "motivos.cancelamento", ...["autonomo.suporte", "autonomo.problema", "empresa.suporte", "empresa.problema"].map((a) => `suporte.assuntos.${a}`)].map((l) => `lista.${l}`);
const PAPEL = { hint: texto(120), text: texto(400), need: true };
const VALORES = {
  ...Object.fromEntries([...LISTAS, "comunidade.assuntos", "comunidade.motivos", ...["cadastro", "desativarAutonomo", "desativarEmpresa", "bloquearEmpresa"].map((m) => `motivosDaEquipe.${m}`)].map((id) => [id, cheia(20)])),
  "documentos.autonomo": cheia(15, PAPEL), "documentos.empresa": cheia(15, PAPEL), recusas: ["envio", "fraude"].flatMap((grupo) => cheia(12, { grupo, text: texto(300) }).map((x) => ({ ...x, id: `${grupo}-${x.id}` }))),
  cursos: cheia(60).map((c) => ({ id: c.id, name: c.name, minutes: 120, points: Array.from({ length: 12 }, () => texto(300)) })), dicas: Array.from({ length: 100 }, (_, i) => ({ id: `d${i}`, about: "chegada", title: nome(i, 60), text: texto(280) })),
  seguro: { valendo: true, aviso: texto(200), cobre: Array.from({ length: 10 }, () => texto(200)), naoCobre: Array.from({ length: 10 }, () => texto(200)), passos: Array.from({ length: 10 }, () => texto(200)), passoEmpresa: texto(200), nota: texto(300), dados: Array.from({ length: 8 }, () => [texto(40), texto(160)]) },
  "duvidas.trabalhar": cheia(30, { text: texto(600) }, 160), "duvidas.empresa": cheia(30, { text: texto(600) }, 160),
  empresa: { razao: texto(300), cnpj: "12.345.678/0001-95", endereco: texto(300), rodape: texto(300), papel: texto(300), nomeDaTaxa: texto(60) }, privacidade: { encarregado: texto(120), email: `${"a".repeat(60)}@${"b".repeat(50)}.com.br` },
  contatos: { whatsapp: "5511999999999", whatsappMensagem: texto(300), telefone: "11999999999", email: `${"a".repeat(60)}@${"b".repeat(50)}.com.br`, horario: texto(120), endereco: texto(300), redes: {} },
};
const VERSOES = Array.from({ length: 80 }, (_, i) => ({ versao: i + 1, em: new Date(Date.parse("2026-12-08T10:00:00-03:00") - (80 - i) * 36e5).toISOString(), por: nome(i, 60), motivo: texto(300), mudou: [{ conteudo: "lista.motivos.falta", antes: cheia(3), itens: Array.from({ length: i % 7 === 0 ? 12 : 1 }, (_, k) => ({ id: `x${k}`, name: `Por que faltou: ${nome(k, 60)}`, from: texto(300), to: nome(k, 60) })) }] }));
const medir = async (page) => { const ruins = {}; for (const w of LARGURAS) { await largura(page, w); const a = await page.evaluate(defeitos); if (a.length) ruins[w] = a; } expect(ruins).toEqual({}); };

for (const id of ["taxas", "repasse", "automatico", "funcoes", "missoes", "presenca", "seguidas", "documentos", "arquivos", "cursos", "seguro", "pontuacao", "comunidade", "avisos", "textos", "listas", "contatos", "prazos", "partes", "donos", "historico"]) test(`Sistema, ${id}, com tudo no limite: cabe, e nada fica quebrado`, async ({ page }) => {
  test.setTimeout(120_000); await comTema(page, "claro");
  await publicarRegras(page, { TOPUP_MIN: 10000, TOPUP_MAX: 10000000, TOPUP: [10000, 25000, 100000, 1000000, 5000000, 10000000], LOW_BALANCE: 1000000, MIN_RATING: [1, 2, 3, 4, 4.5, 5], PAY_TO: { chave: `${"a".repeat(60)}@${"b".repeat(50)}.com.br`, titular: texto(120), banco: texto(120), instrucao: texto(200) } });
  await guardar(page, { local: { "ponto.conteudos": { valores: VALORES, versoes: VERSOES }, "ponto.donos": Array.from({ length: 20 }, (_, i) => ({ id: `a${i + 1}`, email: `${"a".repeat(60)}${i}@${"b".repeat(50)}.com.br`, dono: i < 10, em: "2026-12-01T10:00:00-03:00" })) } });
  await topico(page, id); for (const tema of ["encontro", "tarde"]) { await page.evaluate((t) => { document.documentElement.dataset.theme = t; }, tema); await medir(page); }
  // "{seguro_horas}" e os outros nomes entre chaves são do texto que o admin escreve.
  expect(await page.locator("main").innerText()).not.toMatch(TECNICO); await largura(page, 390); await fotografar(page, `sistema ${id} extremo`);
});
for (const [caso, quem] of [["curto", { nome: "Li" }], ["comum", {}], ["no limite", { nome: EMENDADO.slice(0, 60), email: `${"a".repeat(60)}@${"b".repeat(50)}.com.br`, volume: "muitos" }]]) for (const aba of ["", "conta", "seguranca", "avisos", "aplicativo", "personalizacao", "acessibilidade", "privacidade", "armazenamento", "termos", "ajuda", "sobre"]) test(`Configurações, ${aba || "índice"}, ${caso}: cabe e não mostra texto quebrado`, async ({ page }) => {
  test.setTimeout(90_000); await comTema(page, "claro"); await noAdmin(page); await guardar(page, { local: { "ajustes.admin": quem } }); await abrirTela(page, `/admin/configuracoes${aba && `?topico=${aba}`}`);
  expect.soft(await page.locator("body").innerText()).not.toMatch(QUEBRADO); for (const tema of ["encontro", "tarde"]) { await page.evaluate((t) => { document.documentElement.dataset.theme = t; }, tema); await medir(page); } await largura(page, 390); await fotografar(page, `configuracoes ${aba} ${caso}`);
});
