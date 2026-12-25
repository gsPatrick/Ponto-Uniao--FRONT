/**
 * O que é cada regra que o painel troca: nome, explicação, unidade, limites e quando a troca vale. As mesmas da API (features/regras/regras.constants.js).
 *   api      nome na API                  per    a tela mostra em minutos o que é guardado em horas: mostre valor * per
 *   off      este valor desliga a regra    ask    [EX] falta o cliente ou o advogado confirmar
 */
export const GROUPS = [["dinheiro", "Dinheiro"], ["reserva", "Reserva e presença"], ["faltas", "Faltas e suspensão"], ["horas", "Horas trabalhadas"], ["publicar", "Publicar missões"], ["perfil", "Perfil e cursos"], ["contas", "Contas e convites"]];
const WHEN = {
  missao: "Vale para as missões publicadas depois da troca. As já publicadas continuam como estavam.", reserva: "Vale para as reservas feitas depois da troca. As já feitas continuam como estavam.",
  agora: "Vale na próxima ação de cada pessoa. O que já foi feito não muda.", ganho: "Vale para as horas confirmadas depois da troca. As já confirmadas mantêm a data prevista.",
  antecipacao: "Vale para as antecipações pedidas depois da troca.", recarga: "Vale para as recargas pedidas depois da troca.", fatura: "Vale para as faturas fechadas depois da troca.",
  convite: "Vale para os convites enviados depois da troca. Os já enviados vencem no mesmo dia de antes.",
  turma: "Vale para as turmas criadas depois da troca. As já criadas ficam com os lugares que têm.",
  inscricao: "Vale para as inscrições feitas depois da troca. As já feitas continuam como estavam.",
  alerta: "Vale para as suspeitas marcadas depois da troca. As já marcadas continuam como estavam.",
};
const T = ["autonomo", "empresa"], A = ["autonomo"], E = ["empresa"], ASK = { ask: true };
const r = (id, api, group, name, text, unit, scope, seen, limits) => ({ id, api, group, name, text, unit, scope, when: WHEN[scope], seen, ...limits });
const int = (min, max, more) => ({ min, max, step: 1, ...more });
export const RULE_LIST = [
  r("COMPANY_FEE", "TAXA_MISSAO_PCT", "dinheiro", "Taxa da empresa", "Porcentagem que a empresa paga por cima do valor da pessoa.", "%", "missao", E, { min: 0, max: 50, step: 0.01 }),
  r("PAYOUT_DAY", "REPASSE_DIA_SEMANA", "dinheiro", "Dia do repasse", "Dia da semana em que a equipe faz o Pix dos autônomos.", "dia", "ganho", A, int(0, 6, { ...ASK, options: [[0, "Domingo"], [1, "Segunda"], [2, "Terça"], [3, "Quarta"], [4, "Quinta"], [5, "Sexta"], [6, "Sábado"]] })),
  r("ADVANCE_FEE", "TAXA_ANTECIPACAO_PCT", "dinheiro", "Taxa da antecipação", "Descontada de quem pede para receber antes do repasse.", "%", "antecipacao", A, { min: 0, max: 20, step: 0.01, ...ASK }),
  r("ADVANCE_DAYS", "ANTECIPACAO_DIAS_UTEIS", "dinheiro", "Prazo da antecipação", "Em quantos dias úteis o Pix antecipado sai. 0 é no mesmo dia, ou no próximo dia útil.", "dias úteis", "antecipacao", A, int(0, 10, ASK)),
  r("ADVANCE_UNTIL", "ANTECIPACAO_ATE_H", "dinheiro", "Hora-limite da antecipação", "Até que hora do dia prometido o Pix antecipado sai.", "h", "antecipacao", A, int(1, 23, ASK)),
  r("TOPUP_MIN", "RECARGA_MIN", "dinheiro", "Recarga mínima", "O menor valor que a empresa pode pedir de saldo.", "R$", "recarga", E, int(1, 10000, ASK)),
  r("TOPUP_MAX", "RECARGA_MAX", "dinheiro", "Recarga máxima", "O maior valor que a empresa pode pedir de saldo de uma vez.", "R$", "recarga", E, int(100, 10000000, ASK)),
  r("TOPUP_DAYS", "RECARGA_DIAS", "dinheiro", "Validade da recarga", "Quanto tempo a empresa tem para pagar uma recarga pedida.", "dias", "recarga", E, int(1, 30, ASK)),
  r("LOW_BALANCE", "SALDO_BAIXO", "dinheiro", "Aviso de saldo baixo", "Abaixo deste valor, a unidade recebe um aviso por recarga.", "R$", "agora", E, int(0, 1000000, ASK)),
  r("BILLING", "FATURA_LIGADA", "dinheiro", "Fatura mensal", "Desligada, toda empresa paga antes, com saldo. Ligada, volta a valer a forma de pagar de cada empresa.", "", "missao", E, { options: [[false, "Desligada"], [true, "Ligada"]] }),
  r("DUE_DAY", "FATURA_VENCE_DIA", "dinheiro", "Vencimento da fatura", "Dia do mês seguinte em que a fatura vence.", "dia do mês", "fatura", E, int(1, 28, ASK)),
  r("BLOCK_DAYS", "FATURA_BLOQUEIA_DIAS", "dinheiro", "Bloqueio por atraso", "Dias de atraso da fatura até a empresa deixar de publicar.", "dias", "fatura", E, int(0, 90, ASK)),
  r("ROW_MAX", "SEGUIDAS_MAX", "reserva", "Missões seguidas", "Quantas missões seguidas a mesma pessoa pode ter no mesmo lugar. 0 desliga o limite.", "missões", "agora", T, int(0, 30, { off: 0 })),
  r("ROW_SCOPE", "SEGUIDAS_ESCOPO", "reserva", "Onde contam as seguidas", "Conta as missões da mesma unidade ou de todas as unidades da empresa.", "", "agora", T, { options: [["unidade", "Mesma unidade"], ["empresa", "Empresa inteira"]], ...ASK }),
  r("ROW_REST", "SEGUIDAS_PAUSA_DIAS", "reserva", "Pausa depois das seguidas", "Dias inteiros sem missão ali para a conta recomeçar.", "dias", "agora", T, int(1, 30, ASK)),
  r("BOOK_AHEAD", "RESERVA_DIAS", "reserva", "Janela de reserva", "Quantos dias antes a missão abre para reservar.", "dias", "missao", T, int(1, 90)),
  r("CONFIRM_FROM", "CONFIRMA_DE_H", "reserva", "Confirmação abre", "Quantas horas antes do início a pessoa já pode confirmar a presença.", "h", "reserva", T, int(2, 72)),
  r("CONFIRM_UNTIL", "CONFIRMA_ATE_H", "reserva", "Confirmação fecha", "Quantas horas antes do início acaba o prazo. Sem confirmar, a pessoa perde o lugar.", "h", "reserva", T, int(1, 48)),
  r("CANCEL_UNTIL", "CANCELA_ATE_H", "reserva", "Cancelar sem falta", "Até quantas horas antes do início a pessoa pode cancelar.", "h", "reserva", T, int(0, 72)),
  r("PAUSE_DAYS", "SUSPENSAO_DIAS", "faltas", "Suspensão por falta", "Dias de suspensão na primeira falta, na segunda e assim por diante. O último valor se repete.", "dias", "reserva", T, int(1, 90, { list: 6 })),
  r("ABSENCE_WINDOW", "FALTAS_JANELA_DIAS", "faltas", "Janela das faltas", "As faltas somam dentro destes dias. Depois, a conta zera.", "dias", "reserva", T, int(1, 365)),
  r("UNDO_ABSENCE", "FALTA_DESFAZER_H", "faltas", "Prazo para desfazer uma falta", "Quantas horas a loja tem para desfazer uma falta marcada por engano, contadas de quando marcou. Depois, só pelo suporte.", "h", "reserva", E, int(1, 168)),
  r("PAUSE_UNCONFIRMED", "SUSPENSAO_SEM_CONFIRMAR_H", "faltas", "Suspensão de quem não confirma", "Horas de suspensão de quem não confirmou no prazo. 0 desliga: a pessoa só perde o lugar.", "h", "reserva", T, int(0, 720, { off: 0, ...ASK })),
  r("CHECKIN_FROM", "ENTRADA_ANTES_MIN", "horas", "Entrada antecipada", "Quantos minutos antes do início o check-in abre.", "min", "missao", T, int(0, 180, { per: 60, ...ASK })),
  r("CHECKOUT_UNTIL", "SAIDA_ATE_MIN", "horas", "Saída depois do fim", "Até quantos minutos depois do fim o check-out ainda vale. Depois disso, a pessoa informa os horários e a loja confere.", "min", "missao", T, int(5, 180, { per: 60, ...ASK })),
  r("TOLERANCE", "TOLERANCIA_MIN", "horas", "Tolerância", "Até esta diferença, a pessoa recebe o combinado inteiro.", "min", "missao", T, int(0, 60, { per: 60, ...ASK })),
  r("EXTRA_MAX", "EXTRA_MAX_H", "horas", "Hora extra máxima", "Quanto tempo a mais a loja pode pedir em uma missão.", "h", "missao", T, { min: 0.5, max: 6, step: 0.5, ...ASK }),
  r("HOURS_MIN", "HORAS_MIN", "publicar", "Duração mínima", "A menor duração de uma missão.", "h", "missao", E, { min: 0.5, max: 12, step: 0.5, ...ASK }),
  r("HOURS_MAX", "HORAS_MAX", "publicar", "Duração máxima", "A maior duração de uma missão.", "h", "missao", E, { min: 1, max: 12, step: 0.5, ...ASK }),
  r("SEATS_MAX", "VAGAS_MAX", "publicar", "Lugares por missão", "O máximo de pessoas em uma missão.", "lugares", "missao", E, int(1, 200, ASK)),
  r("MONTHS_AHEAD", "MESES_A_FRENTE", "publicar", "Antecedência máxima", "Até quantos meses à frente a empresa publica.", "meses", "missao", E, int(1, 12, ASK)),
  r("BONUS", "ADICIONAIS", "publicar", "Adicionais", "Porcentagens que a empresa pode oferecer sobre o valor da hora.", "%", "missao", E, int(0, 200, { list: 12, rising: true, keep: [0, 20, 50], ...ASK })),
  r("MIN_RATING", "NOTAS_MINIMAS", "publicar", "Notas mínimas", "Notas que a empresa pode exigir de quem reserva.", "estrelas", "missao", E, { min: 0, max: 5, step: 0.1, list: 6, rising: true, keep: [0], ...ASK }),
  r("FIRST_SCORE", "PRIMEIRA_PONTUACAO", "perfil", "Pontuação inicial", "Com quantos pontos uma conta nova começa.", "pontos", "agora", A, int(0, 100)),
  r("NEAR_KM", "PERTO_KM", "perfil", "Aviso de missão perto", "Até quantos quilômetros da pessoa uma missão nova vira o aviso Missão perto de você.", "km", "agora", A, int(1, 200, ASK)),
  r("PROOF_DAYS", "CARTEIRA_ANALISE_DIAS", "perfil", "Análise da carteira de trabalho", "Prazo para a equipe responder a carteira enviada.", "dias úteis", "agora", A, int(1, 30)),
  r("CLASS_SEATS", "TURMA_LUGARES", "perfil", "Lugares por turma", "Com quantos lugares uma turma nova começa. Cada turma pode ter o seu número.", "lugares", "turma", [], int(1, 500, ASK)),
  r("CLASS_CANCEL_UNTIL", "TURMA_CANCELA_ATE_H", "perfil", "Cancelar a inscrição em turma", "Até quantas horas antes do começo a pessoa pode cancelar e liberar o lugar. 0 é até o começo.", "h", "inscricao", A, int(0, 168, ASK)),
  r("INVITE_DAYS", "CONVITE_DIAS", "contas", "Validade do convite", "Quantos dias o gestor convidado tem para aceitar.", "dias", "convite", E, int(1, 30, ASK)),
  r("FRAUD_BLOCKS_ACCOUNT", "FRAUDE_BLOQUEIA_CONTA", "contas", "Suspeita de fraude bloqueia reservas da conta toda", "Sim: a pessoa não faz reserva nova em nenhuma função até a equipe confirmar ou limpar o alerta. Não: só fica sem a função do documento. Só vale quando a equipe marca a suspeita.", "", "alerta", [], { options: [[true, "Sim"], [false, "Não"]] }),
  r("FRAUD_BLOCKS_COMPANY", "FRAUDE_BLOQUEIA_EMPRESA", "contas", "Suspeita de fraude em documento de empresa bloqueia publicações novas", "Sim: a empresa não publica missão nova até a equipe limpar o alerta. O que já foi publicado, as horas e os pagamentos continuam. Só vale quando a equipe marca a suspeita.", "", "alerta", [], { options: [[true, "Sim"], [false, "Não"]] }),
  r("PROXY_NEEDS_PAPER", "PROCURADOR_PRECISA_PROCURACAO", "contas", "Procurador precisa de procuração aprovada para publicar", "Sim: quem abriu a conta da empresa com procuração não publica nem aumenta lugares até a equipe aprovar a procuração. Sócio e gestor convidado não dependem dela. O que já foi publicado, as horas e o saldo continuam.", "", "agora", [], { options: [[true, "Sim"], [false, "Não"]] }),
  r("CHECKING_JOINS_CLASS", "VERIFICACAO_ENTRA_TURMA", "contas", "Conta em verificação pode se inscrever em curso presencial", "Não: a pessoa só se inscreve depois que a equipe limpar o alerta. Quem já está inscrito não perde o lugar.", "", "inscricao", [], { options: [[true, "Sim"], [false, "Não"]], ...ASK }),
  r("KEY_RECENT_DAYS", "CHAVE_PIX_RECENTE_DIAS", "contas", "Alerta de chave Pix trocada", "Por quantos dias depois da troca o Pix da pessoa aparece com alerta, para a equipe conferir antes de pagar. A troca feita depois do pedido sempre aparece. 0 deixa só essa.", "dias", "agora", [], int(0, 90, ASK)),
];
/** Por nome. Funções e dados para receber têm tela própria e não cabem em um número. */
export const RULE = { ...Object.fromEntries(RULE_LIST.map((x) => [x.id, x])), ROLES: { id: "ROLES", api: "FUNCOES", name: "Funções e valor da hora", scope: "missao", when: WHEN.missao, seen: T }, PAY_TO: { id: "PAY_TO", api: "RECEBER", name: "Dados para receber", scope: "recarga", when: WHEN.recarga, seen: [] } };

const br = (n) => n.toLocaleString("pt-BR");
/** Nas taxas, duas casas exatas, como na API: com três, o código e o banco arredondariam diferente. */
const isStep = (v, step) => (step === 0.01 ? Number(v.toFixed(2)) === v : Math.abs(v / step - Math.round(v / step)) < 1e-6);
function errorOf(rule, value) {
  if (rule.options && !rule.options.some(([v]) => v === value)) return "Escolha uma das opções.";
  if (rule.options) return "";
  const numbers = rule.list ? value : [value];
  if (rule.list && !(Array.isArray(value) && value.length)) return "Deixe pelo menos um valor.";
  if (rule.list && value.length > rule.list) return `Use até ${rule.list} valores.`;
  for (const n of numbers) {
    const v = typeof n === "number" ? n * (rule.per || 1) : NaN;
    if (!Number.isFinite(v)) return "Digite um número.";
    if (v < rule.min - 1e-9) return `O mínimo é ${br(rule.min)}.`;
    if (v > rule.max + 1e-9) return `O máximo é ${br(rule.max)}.`;
    if (!isStep(v, rule.step)) return rule.step === 1 ? "Use um número inteiro." : rule.step === 0.01 ? "Use até duas casas depois da vírgula." : `Use de ${br(rule.step)} em ${br(rule.step)}.`;
  }
  if (rule.rising && value.some((n, i) => i && n <= value[i - 1])) return "Coloque do menor para o maior, sem repetir.";
  if (rule.keep?.some((n) => !value.includes(n))) return rule.id === "BONUS" ? "Mantenha 0, 20 e 50: a tela sugere esses adicionais." : "Mantenha o 0, que é sem nota mínima.";
  return "";
}
/** O erro de um campo, para mostrar enquanto a pessoa edita. Vazio, está certo. */
export const ruleError = (id, value) => errorOf(RULE[id], value);
/** Todas juntas, com o que uma cobra da outra. null ou { rule, text }. */
export function checkRules(v, before) {
  for (const x of RULE_LIST) { const text = errorOf(x, v[x.id]); if (text) return { rule: x.id, text }; }
  if (v.CONFIRM_UNTIL >= v.CONFIRM_FROM) return { rule: "CONFIRM_UNTIL", text: "A confirmação precisa abrir antes de fechar." };
  if (v.HOURS_MIN > v.HOURS_MAX) return { rule: "HOURS_MIN", text: "O mínimo de horas passou do máximo." };
  if (v.TOPUP_MIN > v.TOPUP_MAX) return { rule: "TOPUP_MIN", text: "A recarga mínima passou da máxima." };
  if (before.ROLES.some((a) => !v.ROLES.some((b) => b.id === a.id))) return { rule: "ROLES", text: "Não dá para tirar uma função que já existe. Desligue." };
  if (!v.ROLES.some((x) => !x.inactive)) return { rule: "ROLES", text: "Deixe pelo menos uma função ligada." };
  if (v.ROLES.some((x) => !x.name?.trim() || !(x.rate >= 1 && x.rate <= 1000))) return { rule: "ROLES", text: "Cada função precisa de nome e de um valor da hora entre R$ 1 e R$ 1.000." };
  return null;
}
const sorted = (v) => (Array.isArray(v) ? v.map(sorted) : v && typeof v === "object" ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, sorted(v[k])])) : v);
const same = (a, b) => JSON.stringify(sorted(a)) === JSON.stringify(sorted(b));
const parts = { ROLES: (l) => Object.fromEntries(l.map((x) => [x.id, x])), PAY_TO: (x) => x };
/** [{ regra, item?, antes, depois }]. Função compara uma a uma; dado para receber, campo a campo. */
export const diffRules = (before, after) => Object.keys(after).flatMap((regra) => {
  if (!parts[regra]) return same(before[regra], after[regra]) ? [] : [{ regra, antes: before[regra], depois: after[regra] }];
  const [a, b] = [parts[regra](before[regra]), parts[regra](after[regra])];
  return [...new Set([...Object.keys(a), ...Object.keys(b)])].filter((item) => !same(a[item], b[item])).map((item) => ({ regra, item, antes: a[item] ?? null, depois: b[item] ?? null }));
});
