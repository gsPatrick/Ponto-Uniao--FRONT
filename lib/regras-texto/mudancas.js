/** O que mudou nas regras, em português, para quem usa. A empresa vê a taxa dela; o autônomo nunca. */
import { conta, diaDaSemana, dias, horas, lista, missoes, porcento, reais, suspensao } from "./escrever.js";
import { CITADAS } from "./frases.js";

const T = ["autonomo", "empresa"], A = ["autonomo"], E = ["empresa"];
/** regra: [quem vê, nome, como escrever o valor] */
export const NOMES = {
  BOOK_AHEAD: [T, "Dias à frente para reservar", dias],
  ROW_MAX: [T, "Máximo de missões seguidas", (n) => (n ? missoes(n) : "sem limite")],
  ROW_REST: [T, "Pausa que recomeça a conta", dias],
  ROW_SCOPE: [T, "Onde as missões seguidas contam", (v) => (v === "empresa" ? "na empresa inteira" : "em cada unidade")],
  CONFIRM_FROM: [T, "Confirmação abre antes do início", horas],
  CONFIRM_UNTIL: [T, "Confirmação fecha antes do início", horas],
  PAUSE_UNCONFIRMED: [T, "Suspensão de quem não confirma", (n) => (n ? horas(n) : "nenhuma")],
  CANCEL_UNTIL: [T, "Cancelar sem falta, antes do início", (n) => (n ? horas(n) : "até a hora")],
  PAUSE_DAYS: [T, "Suspensão por falta", (l) => lista(l.map(suspensao))],
  ABSENCE_WINDOW: [T, "Tempo em que as faltas somam", dias],
  UNDO_ABSENCE: [E, "Prazo para a loja desfazer uma falta", (n) => (n ? horas(n) : "só pelo suporte")],
  CHECKIN_FROM: [T, "Entrada abre antes do início", (n) => (n ? horas(n) : "só na hora")],
  CHECKOUT_UNTIL: [T, "Saída fecha depois do fim", horas],
  TOLERANCE: [T, "Diferença que não muda o valor", (n) => (n ? horas(n) : "nenhuma")],
  EXTRA_MAX: [T, "Máximo de hora extra", horas],
  FIRST_SCORE: [A, "Pontuação de quem começa", (n) => conta(n, "ponto", "pontos")],
  NEAR_KM: [A, "Distância do aviso de missão perto", (n) => `${n} km`],
  PAYOUT_DAY: [A, "Dia do repasse", (n) => diaDaSemana(n).nome],
  ADVANCE_FEE: [A, "Taxa para antecipar", (n) => (n ? porcento(n) : "sem taxa")],
  ADVANCE_UNTIL: [A, "Hora-limite do Pix antecipado", (n) => `${n}h`],
  ADVANCE_DAYS: [A, "Prazo do Pix antecipado", (n) => conta(n, "dia útil", "dias úteis")],
  PROOF_DAYS: [A, "Análise da carteira de trabalho", (n) => `${horas(n * 24)} úteis`],
  COMPANY_FEE: [E, "Taxa do Ponto União", (n) => (n ? porcento(n) : "sem taxa")],
  BILLING: [E, "Como a empresa paga", (v) => (v ? "fatura ou saldo" : "saldo, antes")],
  TOPUP_MIN: [E, "Recarga mínima", reais],
  TOPUP_DAYS: [E, "Prazo para pagar a recarga", dias],
  TOPUP_MAX: [E, "Recarga máxima", reais],
  HOURS_MIN: [E, "Menor missão", horas],
  HOURS_MAX: [E, "Maior missão", horas],
  SEATS_MAX: [E, "Máximo de lugares", (n) => conta(n, "lugar", "lugares")],
  INVITE_DAYS: [E, "Validade do convite de gestor", dias],
  MONTHS_AHEAD: [E, "Até quando dá para publicar", (n) => `${conta(n, "mês", "meses")} à frente`],
};
/**
 * versoes: [{ versao, em, mudou: [{ regra, antes, depois }] }], da mais nova à mais antiga, com os nomes daqui.
 * Devolve só as que mudaram algo para este público: [{ versao, em, itens: [{ nome, antes, depois }] }].
 */
export const mudancasDe = (publico, versoes) => versoes
  .map(({ versao, em, mudou }) => ({ versao, em, itens: mudou.filter((m) => NOMES[m.regra]?.[0].includes(publico)).map(({ regra, antes, depois }) => { const [, nome, escreve] = NOMES[regra]; return { regra, nome, antes: escreve(antes), depois: escreve(depois) }; }) }))
  .filter((v) => v.itens.length);
/**
 * O resumo dos termos: regras citadas que mudaram, com o valor de antes da primeira troca e o de agora. O que voltou a ser igual sai.
 * Cada público vê as suas. Os termos são os mesmos para os dois: se só mudou regra do outro, ela aparece, porque é ela que pede o aceite.
 */
export function mudancasLegais(publico, versoes) {
  const juntas = new Map();
  for (const { mudou } of versoes.toSorted((a, b) => a.versao - b.versao)) for (const m of mudou) if (CITADAS.includes(m.regra)) juntas.set(m.regra, { antes: juntas.has(m.regra) ? juntas.get(m.regra).antes : m.antes, depois: m.depois });
  const todas = [...juntas].filter(([, m]) => JSON.stringify(m.antes) !== JSON.stringify(m.depois)), dele = todas.filter(([regra]) => NOMES[regra][0].includes(publico));
  return (dele.length ? dele : todas).map(([regra, m]) => { const [, nome, escreve] = NOMES[regra]; return [nome, antesAgora({ antes: escreve(m.antes), depois: escreve(m.depois) })]; });
}
/**
 * O que mudou depois da versão que a pessoa aceitou: "0.2.4" já inclui o texto da 0.2 e as regras até a versão 4.
 * base: versão do texto de agora. versoes: as trocas de regra. textos: o resumo do texto. Vazia ou desconhecida, `aceita` mostra tudo.
 */
export function mudancasDesde(publico, aceita, { base, versoes, textos }) {
  const vista = Number(/^\d+\.\d+\.(\d+)$/.exec(aceita || "")?.[1] ?? 1), mesmoTexto = aceita === base || (aceita || "").startsWith(`${base}.`);
  const lista = [...mudancasLegais(publico, versoes.filter((v) => v.versao > vista)), ...(mesmoTexto ? [] : textos)];
  return lista.length ? lista : [["As regras voltaram ao que eram", "Vale o mesmo que você já tinha aceitado."]];
}
export const antesAgora = ({ antes, depois }) => `Antes: ${antes}. Agora: ${depois}.`;
