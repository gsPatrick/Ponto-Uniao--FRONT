/** O que dizer a uma empresa bloqueada. Um texto só para todas as telas, igual a faturas/bloqueio-texto.service.js da API. */
import { owesLate } from "@/lib/bills";

const dot = (t) => (/[.!?]$/.test(t) ? t : `${t}.`);
/** settings.contaOrigem diz quem bloqueou: "divida" sai ao pagar. "equipe", ou sem valor, só a equipe tira. */
export const byDebt = (settings) => settings.conta === "bloqueada" && settings.contaOrigem === "divida";
/** Depois de um pagamento ou crédito: a conta volta sozinha? */
export const freesNow = (invoices, settings, day) => byDebt(settings) && !owesLate(invoices, day);
export const FREE = { conta: "ativa", contaMotivo: "", contaOrigem: "" };
export const blockedAs = (origem, motivo = "") => ({ conta: "bloqueada", contaMotivo: motivo, contaOrigem: origem });

/** Desativar não apaga o bloqueio. Reativar devolve a conta ao estado de antes; o bloqueio por dívida, só se ainda houver fatura vencida. */
export const pauseShop = (settings, motivo) => ({ conta: "desativada", contaMotivo: motivo, contaOrigem: "", bloqueioGuardado: settings.conta === "bloqueada" ? { origem: settings.contaOrigem || "equipe", motivo: settings.contaMotivo } : null });
export function resumeShop({ bloqueioGuardado: kept }, invoices, day) {
  const back = kept && (kept.origem !== "divida" || owesLate(invoices, day));
  return { ...(back ? blockedAs(kept.origem, kept.motivo) : FREE), bloqueioGuardado: null };
}

/** A equipe confere um documento da empresa: ninguém publica nem aumenta lugares. O bloqueio, se houver, fala mais alto. Mesmo texto da API. */
export const CHECKING = { title: "A conta da empresa está em verificação", text: "Por enquanto não dá para publicar.", go: ["/empresa/configuracoes?topico=ajuda", "Falar com o suporte"] };
export const CHECKING_SAYS = `${CHECKING.title}. ${CHECKING.text} Se precisar, fale com o suporte.`;

/** Quem abriu a conta com procuração só publica e só aumenta lugares com ela aprovada. Mesmos textos da API, em documentos/procuracao.service.js. */
const NEEDS = "Para publicar ou aumentar lugares, ";
export const PROXY_SAYS = {
  falta: `${NEEDS}envie a procuração em Documentos. Ela vale quando a nossa equipe aprovar.`,
  analise: `${NEEDS}espere a aprovação da procuração. Ela está em análise.`,
};
/** Demonstração: o estado acompanha o que a pessoa faz em Documentos. null quando pode publicar. */
export const proxyStop = ({ semProcuracao, documentos }) => (semProcuracao && PROXY_SAYS[documentos.procuracao] && { estado: documentos.procuracao, texto: PROXY_SAYS[documentos.procuracao] }) || null;

/**
 * Pagar só é a saída quando o bloqueio foi automático, por dívida. No da equipe, a fatura vencida (late) vem à parte.
 * { debt, late, reason, text, go: [endereço, nome] }
 */
export function blockedWhy(invoices, settings, day) {
  const late = owesLate(invoices, day), debt = byDebt(settings);
  if (debt && late) return { debt: true, late, reason: "", text: "A conta está bloqueada. Para voltar a publicar, pague as faturas vencidas.", go: ["/empresa/faturas?aba=fatura", "Ver e pagar"] };
  const why = (settings.contaMotivo || "").trim();
  const reason = why && !debt ? dot(why) : "";
  return { debt: false, late, reason, text: `A conta está bloqueada.${reason && ` Motivo: ${reason}`} Para voltar a publicar, fale com o suporte.${late ? " Também há fatura vencida em aberto." : ""}`, go: ["/empresa/configuracoes?topico=ajuda", "Falar com o suporte"] };
}
