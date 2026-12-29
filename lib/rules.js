/**
 * Os valores iniciais das regras: a versão 1. As que usam `let` a equipe troca pelo painel, e services/rules.js guarda as versões.
 * O `let` serve para MOSTRAR a regra de agora: quem importa vê o valor novo. Leia dentro da função ou do componente, nunca em uma constante no topo do arquivo.
 * Ação nova guarda `ruleVersion: rulesNow().version`. O que já existe usa `rulesOf(x.ruleVersion, m.role)`: a função pode ter regras próprias.
 * [A] vem do que a Anthor publica. [EX] é exemplo nosso, até o cliente definir. [C] é decisão do cliente.
 * Nada aqui conhece a tela.
 */
/** [A] Quem reservou com mais de 12 h confirma entre 12 h e 2 h antes; depois disso perde o lugar. */
export let CONFIRM_FROM = 12;
export let CONFIRM_UNTIL = 2;
/** [A] Cancelar sem falta, até 2 h antes. */
export let CANCEL_UNTIL = 2;
/** [EX] O check-in abre 30 min antes do início. */
export let CHECKIN_FROM = 0.5;
/** [EX] O check-out ainda vale até 30 min depois do fim; passou disso, a pessoa informa os horários. */
export let CHECKOUT_UNTIL = 0.5;
/** [EX] Até 10 min de diferença não muda o valor; passou disso, paga pelos minutos trabalhados. */
export let TOLERANCE = 10 / 60;
/** [C] A suspensão aumenta a cada falta em 30 dias: 24 h, 72 h e 7 dias. */
export let PAUSE_DAYS = [1, 3, 7];
/** [C] Quem não confirma até o prazo perde o lugar e fica suspenso. [EX] As horas. Não conta como falta. */
export let PAUSE_UNCONFIRMED = 24;
/** [C] Quantos dias à frente a pessoa vê e reserva. */
export let BOOK_AHEAD = 5;
/** [C] No máximo 3 missões seguidas na mesma unidade. [EX] Um dia sem missão ali recomeça a conta. */
export let ROW_MAX = 3;
export let ROW_REST = 1;
/** [EX] "unidade" ou "empresa": falta o advogado dizer. ROW_MAX 0 desliga o limite. */
export let ROW_SCOPE = "unidade";
/** [C] A empresa paga por cima do valor da pessoa. Nunca aparece para o autônomo. */
export let COMPANY_FEE = 10;
/** [EX] Taxa da antecipação, em porcentagem: o cliente ainda vai dizer quanto. */
export let ADVANCE_FEE = 2;
/** [EX] O Pix antecipado sai até esta hora, depois destes dias úteis. */
export let ADVANCE_DAYS = 1;
export let ADVANCE_UNTIL = 22;
/** [EX] Dia da semana do repasse: 0 é domingo, 5 é sexta. */
export let PAYOUT_DAY = 5;
export let PAYOUT_HOLIDAY = "depois"; // dia do Pix em feriado: "depois", "antes" ou "manter"
/** [C] A empresa usa saldo pago antes. A fatura mensal fica pronta, mas desligada. */
export let BILLING = false;
/** [EX] Em reais: abaixo disto, a unidade recebe o aviso de saldo baixo, um por recarga. */
export let LOW_BALANCE = 200;
/** [EX] Recarga de saldo, em reais inteiros, e os dias para pagar. */
export let TOPUP_MIN = 50;
export let TOPUP_MAX = 1000000;
export let TOPUP_DAYS = 3;
/** Para onde a empresa paga a recarga. Vazio não bloqueia nada: ela combina o pagamento por fora. */
export let PAY_TO = { tipo: "", chave: "", titular: "", banco: "", instrucao: "" };
/** [EX] Fatura: dia do mês seguinte em que vence, e dias de atraso até bloquear. Só com BILLING. */
export let DUE_DAY = 28;
export let BLOCK_DAYS = 5;
/** [C] Vida fica de fora. O código e o que a pessoa guardou continuam; mude para true e ela volta. */
export let ABSENCE_WINDOW = 30;
/** [C] Horas para a loja desfazer uma falta, contadas de quando marcou. Depois, só pelo suporte. */
export let UNDO_ABSENCE = 48;
/** [A] O seguro vale na loja e no trajeto, de 2 h antes a 2 h depois. */
/** [EX] Até onde uma vaga nova vira o aviso "Missão perto de você". */
export let NEAR_KM = 30;
/** [A] Conta nova começa com 70 pontos. */
export let FIRST_SCORE = 70;
/** [EX] Hora extra: no máximo 2 h, e só com o sim da pessoa. */
export let EXTRA_MAX = 2;
/** [EX] Adicional que a empresa pode oferecer sobre a hora. */
export let BONUS = [0, 10, 20, 30, 50];
/** [EX] Nota mínima que a empresa pode pedir. */
export let MIN_RATING = [0, 4, 4.5];
/** [EX] Limites ao publicar: horas da missão, lugares e meses à frente. */
export let HOURS_MIN = 1;
export let HOURS_MAX = 8;
export let SEATS_MAX = 20;
export let MONTHS_AHEAD = 3;
/** [EX] Quem decide o valor da hora: "fixo" vale a tabela, "minimo" a empresa pode pagar mais, "sugerido" a empresa muda como quiser. Em R$, antes do adicional; 0 é sem piso e sem teto. */
export let RATE_KIND = "fixo";
export let RATE_MIN = 0;
export let RATE_MAX = 0;
/** [C] Dias úteis para conferir a carteira de trabalho. */
export let PROOF_DAYS = 3;
/** [EX] Dias para aceitar o convite de gestor. O prazo fica gravado em cada convite. */
export let INVITE_DAYS = 7;
/** [EX] Turma presencial: lugares com que uma nova começa, e até quantas horas antes dá para cancelar a inscrição. */
export let CLASS_SEATS = 20;
export let CLASS_CANCEL_UNTIL = 24;
/** [C] Suspeita de fraude marcada pela equipe trava reservas novas da conta toda. Nenhuma tela do autônomo ou da empresa mostra esta regra. */
export let FRAUD_BLOCKS_ACCOUNT = true;
/** [C] Suspeita em documento de empresa trava publicações novas. Só a equipe vê esta regra. */
export let FRAUD_BLOCKS_COMPANY = true;
/** [C] Quem abriu a conta da empresa com procuração só publica com ela aprovada. Só a equipe vê esta regra. */
export let PROXY_NEEDS_PAPER = true;
/** [EX] Conta em verificação se inscreve em curso presencial. Só a equipe vê esta regra. */
export let CHECKING_JOINS_CLASS = true;
/** [EX] Por quantos dias a chave Pix trocada aparece com alerta para a equipe. Só a equipe vê esta regra. */
export let KEY_RECENT_DAYS = 7;
/** [A] Conquistas liberam missões especiais. [EX] Os critérios. */
const jobs = (n) => `${n} ${n === 1 ? "missão feita" : "missões feitas"}`;
/** O texto acompanha a regra: é lido na hora de mostrar. */
export const SEALS = [
  { id: "confianca", name: "Confiança", get text() { return `Nota ${TRUST_RATING.toLocaleString("pt-BR")} ou mais e ${jobs(TRUST_DONE)}`; } },
  { id: "pontual", name: "Pontual", get text() { return `${PUNCTUAL_RATE}% de presença e ${jobs(PUNCTUAL_DONE)}`; } },
];
export const sealName = (id) => SEALS.find((s) => s.id === id)?.name || id;
/** [EX] Motivos de entrada negada, ditos na hora pela pessoa. */
export const DENIED = [["cheio", "Disseram que o lugar já foi ocupado"], ["cadastro", "Não acharam meu nome"], ["funcao", "Queriam outra função"], ["roupa", "Roupa ou documento"], ["outro", "Outro motivo"]];

/* As que entraram depois. As mesmas da API, com os nomes daqui. [EX], menos a Vida, que fica de fora por decisão do cliente. */
export let PIX_HOURS = 24, SLIP_DAYS = 3, PAID_NOTICE_DAYS = 5, BILL_WARN_DAYS = 3, BILL_GRACE_DAYS = 7, TOPUP = [200, 500, 1000, 5000], TOPUP_SHOWN_DAYS = 30, TOPUP_PROOF = true;
export let LIMIT_WARN = 80, NIGHT_FROM = 22, NIGHT_TO = 5, NIGHT_BONUS = 20, SUNDAY_BONUS = 20, OPTIONAL_BONUS = 20, HOLIDAY_BONUS = 50, SEAT_WARN = 24;
export let DELAYS = [10, 20, 30, 45], WEIGHT_RATING = 40, WEIGHT_PRESENCE = 40, WEIGHT_DONE = 20, VETERAN = 25, SCORE_FOR = "todos", TRUST_RATING = 4.5;
export let TRUST_DONE = 10, PUNCTUAL_RATE = 95, PUNCTUAL_DONE = 5, GOAL_DONE = [1, 10, 25, 50, 100], GOAL_ROLES = 3, GOAL_PAYOUTS = 5, GOAL_RATING = 4.8;
export let GOAL_FIVES = [10, 30], GOAL_COURSES = [1, 3], RATE_ASK_DAYS = 7, COVER_BEFORE = 2, COVER_AFTER = 2, ACCESS_KEEP = 6, USAGE_KEEP = 12, DRAFT_DAYS = 180, PAPERS_KEEP = 0, CONTRACT_KEEP = 0, FILE_MB = 10, ATTACH_MB = 5, ATTACH_EACH = 5, COURSE_VIDEO_MB = 300, COURSE_VIDEO_WHOLE = true, NOTICE_HOURS = 24, SHIRT_REMIND = 48, OWNER_NEEDS_ACCEPT = true, TEAM_SESSION_HOURS = 12;
export let MONEY_MODE = "manual", FEE_FROM = "adicional_empresa", GATEWAY_TEST_HOURS = 24, GATEWAY_OLD_DAYS = 30, GATEWAY_WARN_DAYS = [1, 7, 15, 30], GATEWAY_FEE_BY = "ponto_uniao", RETRY_MIN = 60;
export let LIFE = false, COMMUNITY = true, SHIRT = true, SHIRT_REQUIRED = true, SHIRT_TO_BOOK = true, SHIRT_PRICE = 49.99, SHIRT_DELIVERY = 0, SHIRT_DAYS_FROM = 10, SHIRT_DAYS_TO = 15, PLACE = true, PLACE_REQUIRED = false, PLACE_EVERY = 5, PLACE_KEEP = 90, PAUSE_NO_ADVANCE = false, INSURANCE = true, COURSES = true, CLASSES = true, ADVANCE = true;
/** Em quantas horas antes e depois o seguro vale. Prefira COVER_BEFORE e COVER_AFTER. */
export let COVER = COVER_BEFORE;
/** Em quantas horas corridas a equipe quer resolver cada fila. 0 é sem prazo. Só o painel lê, por rulesNow().values. */
export const TEAM_TERMS = Object.freeze({ TERM_CADASTROS: 0, TERM_REVISOES: 0, TERM_DOCUMENTOS: 0, TERM_ALERTAS: 0, TERM_VINCULOS: 0, TERM_TURMAS: 0, TERM_HORAS: 0, TERM_NEGADAS: 0, TERM_SUSPENSOES: 0, TERM_CONTESTACOES: 0, TERM_AVALIACOES: 0, TERM_RETIDOS: 0, TERM_SUPORTE: 0, TERM_SEGURO: 0, TERM_CONTAS: 0, TERM_RECARGAS: 0, TERM_PIX_FALHOU: 0, TERM_ENCERRAMENTOS: 0, TERM_COMUNIDADE: 0, TERM_CAMISETAS: 0, TERM_DICAS: 0 });
/** A versão 1. */
export const FIRST_RULES = Object.freeze({
  ...TEAM_TERMS,
  CONFIRM_FROM, CONFIRM_UNTIL, CANCEL_UNTIL, CHECKIN_FROM, CHECKOUT_UNTIL, TOLERANCE, PAUSE_DAYS, PAUSE_UNCONFIRMED, BOOK_AHEAD, ROW_MAX, ROW_REST, COMPANY_FEE,
  ADVANCE_FEE, BILLING, LOW_BALANCE, ABSENCE_WINDOW, UNDO_ABSENCE, FIRST_SCORE, NEAR_KM, EXTRA_MAX, BONUS, MIN_RATING, ROW_SCOPE, ADVANCE_DAYS, ADVANCE_UNTIL, PAYOUT_DAY, PAYOUT_HOLIDAY,
  TOPUP_MIN, TOPUP_MAX, TOPUP_DAYS, PAY_TO, DUE_DAY, BLOCK_DAYS, HOURS_MIN, HOURS_MAX, SEATS_MAX, MONTHS_AHEAD, RATE_KIND, RATE_MIN, RATE_MAX, PROOF_DAYS, INVITE_DAYS, CLASS_SEATS, CLASS_CANCEL_UNTIL, FRAUD_BLOCKS_ACCOUNT, FRAUD_BLOCKS_COMPANY, PROXY_NEEDS_PAPER, CHECKING_JOINS_CLASS, KEY_RECENT_DAYS,
  PIX_HOURS, SLIP_DAYS, PAID_NOTICE_DAYS, BILL_WARN_DAYS, BILL_GRACE_DAYS, TOPUP, TOPUP_SHOWN_DAYS, TOPUP_PROOF, LIMIT_WARN, NIGHT_FROM, NIGHT_TO, NIGHT_BONUS, SUNDAY_BONUS,
  OPTIONAL_BONUS, HOLIDAY_BONUS, SEAT_WARN, DELAYS, WEIGHT_RATING, WEIGHT_PRESENCE, WEIGHT_DONE, VETERAN, SCORE_FOR, TRUST_RATING, TRUST_DONE, PUNCTUAL_RATE, PUNCTUAL_DONE,
  GOAL_DONE, GOAL_ROLES, GOAL_PAYOUTS, GOAL_RATING, GOAL_FIVES, GOAL_COURSES, RATE_ASK_DAYS, COVER_BEFORE, COVER_AFTER, ACCESS_KEEP, USAGE_KEEP, DRAFT_DAYS, PAPERS_KEEP, CONTRACT_KEEP, FILE_MB, ATTACH_MB, ATTACH_EACH, COURSE_VIDEO_MB, COURSE_VIDEO_WHOLE, NOTICE_HOURS, SHIRT_REMIND, SHIRT_PRICE, SHIRT_DELIVERY, SHIRT_DAYS_FROM, SHIRT_DAYS_TO, PLACE, PLACE_REQUIRED, PLACE_EVERY, PLACE_KEEP, OWNER_NEEDS_ACCEPT, TEAM_SESSION_HOURS, MONEY_MODE, FEE_FROM, GATEWAY_TEST_HOURS, GATEWAY_OLD_DAYS, GATEWAY_WARN_DAYS, GATEWAY_FEE_BY, RETRY_MIN, LIFE, COMMUNITY, SHIRT, SHIRT_REQUIRED, SHIRT_TO_BOOK, PAUSE_NO_ADVANCE,
  INSURANCE, COURSES, CLASSES, ADVANCE,
});
/** Só services/rules.js chama. */
export function applyRules(values) {
  ({
  CONFIRM_FROM, CONFIRM_UNTIL, CANCEL_UNTIL, CHECKIN_FROM, CHECKOUT_UNTIL, TOLERANCE, PAUSE_DAYS, PAUSE_UNCONFIRMED, BOOK_AHEAD, ROW_MAX, ROW_REST, COMPANY_FEE,
  ADVANCE_FEE, BILLING, LOW_BALANCE, ABSENCE_WINDOW, UNDO_ABSENCE, FIRST_SCORE, NEAR_KM, EXTRA_MAX, BONUS, MIN_RATING, ROW_SCOPE, ADVANCE_DAYS, ADVANCE_UNTIL, PAYOUT_DAY, PAYOUT_HOLIDAY,
  TOPUP_MIN, TOPUP_MAX, TOPUP_DAYS, PAY_TO, DUE_DAY, BLOCK_DAYS, HOURS_MIN, HOURS_MAX, SEATS_MAX, MONTHS_AHEAD, RATE_KIND, RATE_MIN, RATE_MAX, PROOF_DAYS, INVITE_DAYS, CLASS_SEATS, CLASS_CANCEL_UNTIL, FRAUD_BLOCKS_ACCOUNT, FRAUD_BLOCKS_COMPANY, PROXY_NEEDS_PAPER, CHECKING_JOINS_CLASS, KEY_RECENT_DAYS,
  PIX_HOURS, SLIP_DAYS, PAID_NOTICE_DAYS, BILL_WARN_DAYS, BILL_GRACE_DAYS, TOPUP, TOPUP_SHOWN_DAYS, TOPUP_PROOF, LIMIT_WARN, NIGHT_FROM, NIGHT_TO, NIGHT_BONUS, SUNDAY_BONUS,
  OPTIONAL_BONUS, HOLIDAY_BONUS, SEAT_WARN, DELAYS, WEIGHT_RATING, WEIGHT_PRESENCE, WEIGHT_DONE, VETERAN, SCORE_FOR, TRUST_RATING, TRUST_DONE, PUNCTUAL_RATE, PUNCTUAL_DONE,
  GOAL_DONE, GOAL_ROLES, GOAL_PAYOUTS, GOAL_RATING, GOAL_FIVES, GOAL_COURSES, RATE_ASK_DAYS, COVER_BEFORE, COVER_AFTER, ACCESS_KEEP, USAGE_KEEP, DRAFT_DAYS, PAPERS_KEEP, CONTRACT_KEEP, FILE_MB, ATTACH_MB, ATTACH_EACH, COURSE_VIDEO_MB, COURSE_VIDEO_WHOLE, NOTICE_HOURS, SHIRT_REMIND, SHIRT_PRICE, SHIRT_DELIVERY, SHIRT_DAYS_FROM, SHIRT_DAYS_TO, PLACE, PLACE_REQUIRED, PLACE_EVERY, PLACE_KEEP, OWNER_NEEDS_ACCEPT, TEAM_SESSION_HOURS, MONEY_MODE, FEE_FROM, GATEWAY_TEST_HOURS, GATEWAY_OLD_DAYS, GATEWAY_WARN_DAYS, GATEWAY_FEE_BY, RETRY_MIN, LIFE, COMMUNITY, SHIRT, SHIRT_REQUIRED, SHIRT_TO_BOOK, PAUSE_NO_ADVANCE,
  INSURANCE, COURSES, CLASSES, ADVANCE,
  } = { ...FIRST_RULES, ...values });
  COVER = COVER_BEFORE;
}
