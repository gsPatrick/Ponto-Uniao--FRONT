/**
 * Todas as regras do negócio em um lugar. Mudou uma regra, muda aqui.
 * [A] vem do que a Anthor publica. [EX] é exemplo nosso, até o cliente definir.
 * Nada aqui conhece a tela.
 */
/** [A] Quem reservou com mais de 12 h confirma entre 12 h e 2 h antes; depois disso perde o lugar. */
export const CONFIRM_FROM = 12;
export const CONFIRM_UNTIL = 2;
/** [A] Cancelar sem falta, até 2 h antes. */
export const CANCEL_UNTIL = 2;
/** [EX] O check-in abre 30 min antes do início. */
export const CHECKIN_FROM = 0.5;
/** [EX] Até 10 min de diferença não muda o valor; passou disso, paga pelos minutos trabalhados. */
export const TOLERANCE = 10 / 60;
/** [A] A suspensão aumenta a cada falta em 30 dias. [EX] Os dias. */
export const PAUSE_DAYS = [3, 7, 15];
export const ABSENCE_WINDOW = 30;
/** [A] O seguro vale na loja e no trajeto, de 2 h antes a 2 h depois. */
export const COVER = 2;
/** [EX] Até onde uma vaga nova vira o aviso "Vaga perto de você". */
export const NEAR_KM = 30;
/** [A] Conta nova começa com 70 pontos. */
export const FIRST_SCORE = 70;
/** [EX] Hora extra: no máximo 2 h, e só com o sim da pessoa. */
export const EXTRA_MAX = 2;
/** [EX] Adicional que a empresa pode oferecer sobre a hora. */
export const BONUS = [0, 10, 20, 30, 50];
/** [EX] Nota mínima que a empresa pode pedir. */
export const MIN_RATING = [0, 4, 4.5];
/** [EX] O que a loja oferece além do valor. */
export const PERKS = [["refeicao", "Refeição"], ["lanche", "Lanche"], ["transporte", "Ajuda de transporte"], ["estacionamento", "Estacionamento"], ["armario", "Armário"], ["uniforme", "Uniforme emprestado"]];
export const perkName = (id) => PERKS.find(([p]) => p === id)?.[1] || id;
/** [A] Conquistas liberam missões especiais. [EX] Os critérios. */
export const SEALS = [
  { id: "confianca", name: "Confiança", text: "Nota 4,5 ou mais e 10 missões feitas" },
  { id: "pontual", name: "Pontual", text: "95% de presença e 5 missões feitas" },
];
export const sealName = (id) => SEALS.find((s) => s.id === id)?.name || id;
/** [EX] Motivos de entrada negada, ditos na hora pela pessoa. */
export const DENIED = [["cheio", "Disseram que a vaga já foi ocupada"], ["cadastro", "Não acharam meu nome"], ["funcao", "Queriam outra função"], ["roupa", "Roupa ou documento"], ["outro", "Outro motivo"]];
