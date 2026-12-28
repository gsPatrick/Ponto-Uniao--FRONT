/** A recarga de saldo: a regra que vale para um pedido novo e a situação de cada pedido. As mesmas sete situações da API. */
/** Recebe os valores de uma versão das regras e devolve { min, max, days, proof, payTo }. payTo nulo: não há dados cadastrados, e a empresa combina o pagamento com o Ponto União. */
export function topUpRule({ TOPUP_MIN: min, TOPUP_MAX: max, TOPUP_DAYS: days, TOPUP_PROOF: proof, PAY_TO: to }) {
  return { min, max, days, proof, payTo: Object.values(to).some(Boolean) ? to : null };
}
/** Quem disse que pagou espera a conferência, e o pedido não vence mais. */
export function phaseOf(r) {
  if (r.situacao === "paga") return r.recebido && r.recebido !== r.valor ? "diferente" : "confirmada";
  if (["recusada", "cancelada"].includes(r.situacao)) return r.situacao;
  if (r.informadaEm) return "conferencia";
  return r.situacao === "vencida" || new Date(r.venceEm) <= new Date() ? "vencida" : "aguardando";
}
export const PHASES = {
  aguardando: "Esperando o pagamento", conferencia: "Em conferência", confirmada: "Confirmada", diferente: "Entrou outro valor",
  recusada: "Não confirmada", vencida: "O prazo passou", cancelada: "Cancelada",
};
export const isChecking = (r) => phaseOf(r) === "conferencia";
/** Ainda dá para pagar, avisar ou corrigir. */
export const isOpen = (r) => ["aguardando", "conferencia", "recusada", "vencida"].includes(phaseOf(r));
const DAY = 864e5;
const KEEP = 30; // [EX] dias que a recarga resolvida ou vencida continua na lista
/** As que esperam algo primeiro; as resolvidas, enquanto forem recentes. */
export function topUps(list = []) {
  const when = (r) => new Date(r.conferidaEm || r.informadaEm || r.criadaEm);
  const live = (r) => ["aguardando", "conferencia"].includes(phaseOf(r));
  return list.filter((r) => live(r) || Date.now() - when(r) < KEEP * DAY).sort((a, b) => live(b) - live(a) || when(b) - when(a));
}
/** A que cai sozinha pela Efí não pede aviso nem comprovante. Nas outras, vale a regra do pedido. */
export const needsProof = (r) => !r.automatica && r.pedeComprovante !== false && !r.comprovante;
/** O comprovante no seletor de arquivo. A API só diz se ele existe; a demonstração guarda nome e tamanho. */
export const proofOf = ({ comprovante: c }) => (c?.name ? { value: c } : { sent: !!c });
