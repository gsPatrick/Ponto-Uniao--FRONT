/**
 * Todo texto que fala de uma regra muda com ela. Lê os textos pelo mesmo caminho das telas, depois de publicar a troca de verdade.
 * Duas rodadas com todos os números diferentes: o número que aparece nas duas não veio da regra, foi escrito à mão.
 */
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { beforeEach, test } from "node:test";
import { ligarAparelho } from "../apoio/aparelho.js";
import { parar, semDemora } from "../apoio/relogio.js";

parar();
const aparelho = ligarAparelho();
const { publishRules, resetRules, rulesNow } = await import("@/services/rules");
const { RULE_LIST } = await import("@/lib/ruleList"), { FIRST_RULES } = await import("@/lib/rules"), { FIRST_ROLES } = await import("@/lib/missions");
const autonomo = (await import("@/components/app/Rules/worker")).default, empresa = (await import("@/components/app/Rules/company")).default;
const duvidas = (await import("@/components/site/SiteFaq/questions")).default, metas = (await import("@/lib/metas")).default;
const [termos, conta, privacidade] = await Promise.all(["termos", "contaPropria", "privacidade"].map(async (n) => (await import(`@/lib/legal/${n}.js`)).default));
const legal = await import("@/lib/legal/meta"), { mudancasDe } = await import("@/lib/regras-texto/mudancas"), { rulesHistory } = await import("@/services/rules");

beforeEach(() => { aparelho.localStorage.clear(); resetRules(); });
const trocar = async (values) => { resetRules(); await semDemora(publishRules({ values, reason: "Teste", password: "certa1234" })); };
const frasesEm = (v, chave = "") => (typeof v === "string" ? (["id", "href", "kind", "words", "name", "group", "conta"].includes(chave) ? [] : [v]) : Array.isArray(v) ? v.flatMap((x) => frasesEm(x)) : v && typeof v === "object" ? Object.entries(v).flatMap(([k, x]) => frasesEm(x, k)) : []);
const doTrabalhador = () => ({ regras: autonomo(rulesNow().values), duvidas: duvidas.trabalhar, conta, resumo: legal.LEGAL_CHANGES.autonomo, metas: metas(rulesNow().values, 15).map((m) => m.text) });
const tudo = () => ({ ...doTrabalhador(), regrasEmpresa: empresa(rulesNow().values), duvidasEmpresa: duvidas.empresa, resumoEmpresa: legal.LEGAL_CHANGES.empresa, termos, privacidade, historico: ["autonomo", "empresa"].map((p) => mudancasDe(p, rulesHistory()).map((h) => h.itens)) });
const lido = (x = tudo()) => frasesEm(x);

const RUIM = [
  [/undefined|NaN|\[object|\bnull\b|\btrue\b|\bfalse\b|Infinity/, "sobra de código"], [/\{[^}]*\}?/, "chave à vista"],
  [/(?<![\d.,])0 (minutos?|horas?|dias?|meses|missões|lugares)\b/, "zero escrito como quantidade"],
  [/(?<![\d.,ªº])1 (minutos|horas|dias|meses|missões|lugares|dias úteis)\b/, "plural com 1"],
  [/ [.,;:]|\.\.|,\.|: ?\.|^\s*[.,]|\s{2,}|^$/, "buraco na frase"], [/(?:^|[.!?] )[a-zà-ú]/, "frase sem maiúscula"],
];
/** Um item de lista e um pedaço do desenho começam em minúscula: só a frase inteira precisa da maiúscula. */
const conferir = (quando, textos = lido()) => {
  assert.ok(textos.length > 150, `${quando}: só ${textos.length} textos lidos`);
  for (const bruto of textos) {
    const t = bruto.replace(/ ?\[\[.*?\]\]/g, " x").replace("e-mail…", ""), inteira = /[.!?]$/.test(t) && /^[A-ZÀ-Ú]/.test(t);
    for (const [r, nome] of RUIM) if (nome !== "frase sem maiúscula" || inteira) assert.doesNotMatch(t, r, `${quando}, ${nome}: ${bruto}`);
  }
};
/** Os valores que o painel deixa pôr: as pontas, o zero, o um e cada opção. */
function valoresDe({ id, options, min, max, list, exact, keep = [], step = 1, per = 1 }) {
  if (options) return options.map(([v]) => v);
  const pontas = [...new Set([min, max, ...[0, 1, 2].filter((n) => n >= min && n <= max)])];
  if (!list) return pontas.map((n) => n / per);
  if (exact) return [Array.from({ length: list }, (_, i) => min + i * step), Array.from({ length: list }, (_, i) => max - (list - 1 - i) * step)];
  return [keep.length ? keep : [min], [...new Set([...keep, min, max])].sort((a, b) => a - b), FIRST_RULES[id].slice(0, 1)];
}
/** O que o painel recusa por causa de outra regra vai junto com ela. Sem curso, nenhuma função pode pedir curso. */
const semCurso = FIRST_ROLES.map(({ training: _, ...r }) => r);
const COMPANHIA = {
  SHIRT_DAYS_FROM: (v) => ({ SHIRT_DAYS_TO: Math.max(v, 15) }), SHIRT_DAYS_TO: (v) => ({ SHIRT_DAYS_FROM: Math.min(v, 10) }),
  CONFIRM_FROM: (v) => ({ CONFIRM_UNTIL: Math.min(v - 1, 2) }), CONFIRM_UNTIL: (v) => ({ CONFIRM_FROM: v + 1 }), HOURS_MIN: (v) => ({ HOURS_MAX: Math.max(v, 8) }), HOURS_MAX: (v) => ({ HOURS_MIN: Math.min(v, 1) }),
  TOPUP_MIN: (v) => ({ TOPUP_MAX: Math.max(v, 100) }), TOPUP_MAX: () => ({ TOPUP_MIN: 1 }), COURSES: (v) => (v ? {} : { ROLES: semCurso }), RATE_MIN: (v) => ({ RATE_KIND: "minimo", RATE_MAX: v ? 1000 : 0 }), RATE_MAX: (v) => ({ RATE_KIND: "minimo", ...(v && { ROLES: FIRST_ROLES.map((r) => ({ ...r, rate: Math.min(r.rate, v) })) }) }),
  WEIGHT_RATING: (v) => ({ WEIGHT_PRESENCE: 100 - v, WEIGHT_DONE: 0 }), WEIGHT_PRESENCE: (v) => ({ WEIGHT_RATING: 100 - v, WEIGHT_DONE: 0 }), WEIGHT_DONE: (v) => ({ WEIGHT_RATING: 100 - v, WEIGHT_PRESENCE: 0 }),
};
/** Não destravam sozinhas: dependem do advogado ou da conta na Efí. */
const TRAVADAS = ["FEE_FROM", "GATEWAY_FEE_BY", "MONEY_MODE"];
const igual = (a, b) => JSON.stringify(a) === JSON.stringify(b);

test("cada regra, em cada valor que o painel aceita: nenhuma frase quebra", async () => {
  conferir("valores iniciais"); let trocas = 0; const recusadas = [];
  for (const regra of RULE_LIST.filter((r) => !TRAVADAS.includes(r.id))) for (const v of valoresDe(regra)) {
    if (igual(v, FIRST_RULES[regra.id])) continue;
    const values = { [regra.id]: v, ...COMPANHIA[regra.id]?.(v) };
    try { await trocar(values); } catch (e) { recusadas.push(`${regra.id} ${JSON.stringify(v)}: ${e.message}`); continue; }
    conferir(`${regra.id} = ${JSON.stringify(v)}`); trocas++;
  }
  assert.deepEqual(recusadas, []); assert.ok(trocas > 150, `só ${trocas} trocas`);
});

const A = { PLACE_KEEP: 47, SHIRT_PRICE: 31.5, SHIRT_DELIVERY: 8.25, SHIRT_DAYS_FROM: 26, SHIRT_DAYS_TO: 28, CONFIRM_FROM: 13, CONFIRM_UNTIL: 3, CANCEL_UNTIL: 4, CHECKIN_FROM: 17 / 60, CHECKOUT_UNTIL: 19 / 60, TOLERANCE: 7 / 60, PAUSE_DAYS: [5, 8, 11], PAUSE_UNCONFIRMED: 14, BOOK_AHEAD: 6, ROW_MAX: 9, ROW_REST: 12, ADVANCE_FEE: 2.1, ADVANCE_DAYS: 4, ADVANCE_UNTIL: 21, PAYOUT_DAY: 2, TOPUP_MIN: 61, TOPUP_DAYS: 16, ABSENCE_WINDOW: 33, UNDO_ABSENCE: 47, FIRST_SCORE: 71, EXTRA_MAX: 5, HOURS_MIN: 1.5, HOURS_MAX: 10, SEATS_MAX: 23, MONTHS_AHEAD: 7, PROOF_DAYS: 9, INVITE_DAYS: 22, CLASS_CANCEL_UNTIL: 25, COMPANY_FEE: 12, ACCESS_KEEP: 26, TRUST_RATING: 4.1, TRUST_DONE: 27, PUNCTUAL_RATE: 81, PUNCTUAL_DONE: 28, WEIGHT_RATING: 34, WEIGHT_PRESENCE: 35, WEIGHT_DONE: 31, VETERAN: 29, GOAL_DONE: [2, 36, 37, 38, 39], GOAL_ROLES: 4, GOAL_PAYOUTS: 41, GOAL_RATING: 4.2, GOAL_FIVES: [42, 43], GOAL_COURSES: [2, 5], NEAR_KM: 44 };
const B = { PLACE_KEEP: 71, SHIRT_PRICE: 77.7, SHIRT_DELIVERY: 9.4, SHIRT_DAYS_FROM: 34, SHIRT_DAYS_TO: 36, CONFIRM_FROM: 51, CONFIRM_UNTIL: 46, CANCEL_UNTIL: 52, CHECKIN_FROM: 53 / 60, CHECKOUT_UNTIL: 54 / 60, TOLERANCE: 56 / 60, PAUSE_DAYS: [57, 58, 59], PAUSE_UNCONFIRMED: 62, BOOK_AHEAD: 63, ROW_MAX: 24, ROW_REST: 20, ADVANCE_FEE: 6.4, ADVANCE_DAYS: 10, ADVANCE_UNTIL: 15, PAYOUT_DAY: 4, TOPUP_MIN: 64, TOPUP_DAYS: 18, ABSENCE_WINDOW: 65, UNDO_ABSENCE: 66, FIRST_SCORE: 67, EXTRA_MAX: 6, HOURS_MIN: 2, HOURS_MAX: 11, SEATS_MAX: 68, MONTHS_AHEAD: 5, PROOF_DAYS: 19, INVITE_DAYS: 17, CLASS_CANCEL_UNTIL: 69, COMPANY_FEE: 14, ACCESS_KEEP: 72, TRUST_RATING: 3.3, TRUST_DONE: 73, PUNCTUAL_RATE: 74, PUNCTUAL_DONE: 76, WEIGHT_RATING: 21, WEIGHT_PRESENCE: 32, WEIGHT_DONE: 47, VETERAN: 77, GOAL_DONE: [3, 78, 79, 82, 83], GOAL_ROLES: 6, GOAL_PAYOUTS: 84, GOAL_RATING: 3.6, GOAL_FIVES: [85, 86], GOAL_COURSES: [3, 7], NEAR_KM: 87 };
/** Números que não são regra do painel. Entrou outro? Se a equipe pode trocar, leia da regra; se não, escreva aqui o motivo. */
const FIXOS = {
  "18 anos": "lei", "15 dias": "LGPD", "100": "exemplos em R$ e a escala da pontuação", "13º": "lei", "1 a 5": "a escala da avaliação", "192": "SAMU", "193": "Bombeiros", "190": "Polícia", "80": "exemplo da taxa", "R$ 100,00": "exemplo de antecipar", "R$ 80,00": "exemplo da taxa", "13.709": "LGPD", "2018": "LGPD", "0.3": "versão do texto",
};
const NUMEROS = /R\$\s?[\d.]+(?:,\d+)?|\d+(?:[.,]\d+)*(?:\s?%|ª|º|h\d*| (?:minutos?|horas?|dias?|meses|mês|missões|missão|lugares|pontos|anos|km|repasses|cursos|funções|avaliações)\b)?|\b(?:domingo|segunda|terça|quarta|quinta|sexta|sábado)s?\b/g;
const numeros = (textos) => new Set(textos.flatMap((t) => t.replace(/\[\[.*?\]\]|5x2/g, "").match(NUMEROS) ?? []).map((n) => n.replace(/\s/g, " ")));
/** Sem o resumo do que mudou: ele diz o valor de antes de propósito. */
const semHistorico = () => { const { historico: _, resumo: _r, resumoEmpresa: _e, ...x } = tudo(); return frasesEm(x); };
/** [[número, frase]] do que aparece igual nas duas rodadas e não está em FIXOS. */
const escritosAMao = (a, b) => [...numeros(a)].filter((n) => numeros(b).has(n) && !(n in FIXOS) && !Object.keys(FIXOS).some((f) => f.split(" ").includes(n)) && !/^[1-6]ª$/.test(n)).map((n) => [n, b.find((t) => numeros([t]).has(n))]);
test("nenhum texto guarda o número de antes: o que aparece com todas as regras trocadas veio da regra", async () => {
  await trocar(A); conferir("rodada A"); const a = semHistorico(); await trocar(B); conferir("rodada B"); const b = semHistorico();
  assert.deepEqual(escritosAMao(a, b), []);
  // A prova: uma frase com o número digitado, sem ler a regra, é acusada em qualquer uma destas formas.
  for (const t of ["Cancele até 2 horas antes.", "O Pix cai toda sexta.", "A taxa é de 10%.", "A recarga mínima é de R$ 50,00.", "Contam as faltas dos últimos 30 dias.", "Peça até 20 lugares."]) assert.equal(escritosAMao([...a, t], [...b, t]).length, 1, t);
});
test("parte desligada, fatura, taxa zero e uma suspensão só: a frase muda de jeito", async () => {
  const ler = () => lido({ ...tudo(), historico: [], resumo: [], resumoEmpresa: [] }).join("\n");
  await trocar({ ADVANCE: false }); assert.doesNotMatch(ler(), /antecip/i); assert.ok(!duvidas.trabalhar.some((p) => p.q === "Posso receber antes?"));
  await trocar({ INSURANCE: false }); assert.ok(!duvidas.trabalhar.some((p) => /seguro/i.test(p.q)));
  await trocar({ COURSES: false, CLASSES: false, ROLES: semCurso }); // As metas de curso saem na tela (badges.js), e a privacidade fala do que já foi guardado.
  const { metas: _m, privacidade: _p, ...semMetas } = tudo(); assert.deepEqual(lido({ ...semMetas, historico: [], resumo: [], resumoEmpresa: [] }).filter((t) => /\bcursos?\b|treinamento|experiência comprovada/i.test(t)), []);
  await trocar({ PAUSE_DAYS: [2] }); assert.match(ler(), /São 48 horas por falta\./); assert.doesNotMatch(ler(), /conforme as faltas/);
  await trocar({ BILLING: true }); assert.match(ler(), /Na fatura, entram só as horas confirmadas/); assert.doesNotMatch(ler(), /(^|\. )(Sem saldo|O resto volta|O valor é separado|O valor e a taxa voltam)/m);
  await trocar({ COMPANY_FEE: 0 }); assert.doesNotMatch(lido([empresa(rulesNow().values)]).join("\n"), /com a taxa|mais a taxa|e a taxa voltam|por cima do valor/);
  await trocar({ BONUS: [0] }); assert.doesNotMatch(lido([empresa(rulesNow().values)]).join("\n"), /adicional/);
});
test("função renomeada, criada e desligada: a dúvida acompanha", async () => {
  const ler = () => duvidas.empresa.find((p) => p.q === "Quais funções posso pedir?").a;
  assert.match(ler(), /^Operador de caixa, reposição, .* e outras funções feitas na loja\.$/);
  await trocar({ ROLES: [{ ...FIRST_ROLES[0], name: "Frente de caixa" }, { ...FIRST_ROLES[1], inactive: true }, ...FIRST_ROLES.slice(2).map((r, i) => ({ ...r, inactive: i > 0 }))] });
  assert.equal(ler(), "Frente de caixa e estoque.");
});
test("o autônomo não lê a taxa da empresa, com nenhuma regra", async () => {
  for (const v of [{ COMPANY_FEE: 0 }, { COMPANY_FEE: 13 }, { BILLING: true }, { INSURANCE: false }]) { await trocar(v); assert.doesNotMatch(frasesEm(doTrabalhador()).join("\n"), /13\s?%|por cima|taxa do Ponto|empresa paga uma taxa/i); }
});
/** Descontar a taxa de quem trabalha espera o advogado. Destravar sem escrever o texto dele deixaria os termos dizendo que ele recebe o valor inteiro. */
test("os textos de quem trabalha ainda não sabem falar da taxa descontada: a opção continua travada", async () => {
  const { frases, preencher } = await import("@/lib/regras-texto/frases"), t = (await import("@/lib/regras-texto/textos/termos")).default;
  const ler = (FEE_FROM) => JSON.stringify(preencher(t, frases({ ...FIRST_RULES, FEE_FROM })));
  if (ler("desconto_trabalhador") !== ler("adicional_empresa")) return; // o texto existe: a trava pode sair
  await assert.rejects(trocar({ FEE_FROM: "desconto_trabalhador" }));
});
/** Os números com unidade escritos nas telas, fora do painel e do site. Cada um está aqui porque nenhuma regra manda nele. */
const NAS_TELAS = Object.entries({
  // Exemplos de aviso e de adicional: não prometem nada.
  "components/app/Settings/Extras.js": ["1,1 km", "3 horas", "5 pontos"], "lib/push/compose.js": ["3 horas"], "components/worker/WorkerEarnings/Extract.js": ["no domingo"], "lib/samples.js": ["R$ 0,00"],
  // Escolhas da própria pessoa ou da empresa, e filtros.
  "components/app/Settings/topics.js": ["1 hora", "12 horas", "3 horas"], "lib/push/auto.js": ["1 hora"], "components/company/CompanyAccount/fields.js": ["24 horas", "48 horas", "72 horas", "R$ 1.000", "R$ 10.000", "R$ 2.000", "R$ 20.000", "R$ 5.000"],
  "lib/filters.js": ["1 km", "10 km", "2 km", "20 km", "30 km", "5 km", "60 km", "R$ 100", "R$ 150", "R$ 70"],
  "lib/calendar.js": ["3 horas"], "lib/lock.js": ["1 minuto", "15 minutos", "5 minutos"],
  // O período que a tela mostra, contagem no singular e a escala da pontuação.
  "lib/reports.js": ["3 meses", "7 dias", "da segunda"], "components/company/CompanyAccount/Units.js": ["7 dias"], "components/company/CompanyHome/Cards.js": ["7 dias"], "components/worker/WorkerProfile/Agenda.js": ["90 dias"], "components/worker/WorkerEarnings/Overview.js": ["1 dia"], "components/worker/WorkerProfile/Reputation.js": ["100 pontos"], "components/organisms/PayChart/PayChart.js": ["100%"],
  // Lista inicial da reserva de cada pessoa: a equipe troca em Listas.
  "lib/config/listas.js": ["10%", "15%", "20%", "30%", "5%"],
}).flatMap(([f, l]) => l.map((n) => `${f}: ${n}`));
test("nenhuma tela do autônomo, da empresa ou comum ganha número de regra escrito à mão", () => {
  const RAIZ = new URL("../../", import.meta.url), UNIDADE = /(?<![\d.,:\-$\w])\d+(?:,\d+)?\s?(?:%|(?:horas?|dias?|minutos?|meses|km|lugares|missões|faltas|pontos)\b)|R\$\s?\d[\d.,]*|\b(?:tod[ao]|n[ao]|d[ao]) (?:segunda|terça|quarta|quinta|sexta|sábado|domingo)\b/g;
  const achados = ["components", "lib", "services"].flatMap((p) => readdirSync(new URL(p, RAIZ), { recursive: true }).filter((f) => f.endsWith(".js")).map((f) => `${p}/${f}`))
    .filter((f) => !/\/(admin|site)\/|sections?\/|Section\/|lib\/(regras-texto|rules|ruleList|site)|[Dd]emo|many\.js|Samples|services\/(missions|classes)/.test(f))
    .flatMap((f) => readFileSync(new URL(f, RAIZ), "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|\s)\/\/.*$/gm, "$1").split("\n").flatMap((l) => [...(l.match(UNIDADE) ?? [])].map((n) => `${f}: ${n.replace(/\s/g, " ")}`)));
  assert.deepEqual([...new Set(achados)].toSorted(), NAS_TELAS.toSorted(), "é regra? leia de useRules(). Não é? escreva em NAS_TELAS");
});
