/** O que dizer a uma empresa bloqueada. Um texto só para todas as telas, igual a faturas/bloqueio-texto.service.js da API. */
import { owesLate } from "@/lib/bills";
import { can } from "@/lib/company";
import * as rules from "@/lib/rules";
import { configAt } from "@/services/config";

const tidy = (t) => t.replace(/\s+/g, " ").trim();
const dot = (t) => (/[.!?]$/.test(t) ? t : `${t}.`);
/** settings.contaOrigem diz quem bloqueou: "divida" sai ao pagar. "equipe", ou sem valor, só a equipe tira. */
export const byDebt = (settings) => settings.conta === "bloqueada" && settings.contaOrigem === "divida";
/** Depois de um pagamento ou crédito: a conta volta sozinha? */
export const freesNow = (invoices, settings, day) => byDebt(settings) && !owesLate(invoices, day);
export const FREE = { conta: "ativa", contaMotivo: "", contaOrigem: "", bloqueadoEm: "" };
/** `em`: a hora do bloqueio. O texto é o que valia nela, mesmo que a equipe troque depois. */
export const blockedAs = (origem, motivo = "", em = new Date().toISOString()) => ({ conta: "bloqueada", contaMotivo: motivo, contaOrigem: origem, bloqueadoEm: em });

/** Desativar não apaga o bloqueio. Reativar devolve a conta ao estado de antes; o bloqueio por dívida, só se ainda houver fatura vencida. */
export const pauseShop = (settings, motivo) => ({ conta: "desativada", contaMotivo: motivo, contaOrigem: "", bloqueioGuardado: settings.conta === "bloqueada" ? { origem: settings.contaOrigem || "equipe", motivo: settings.contaMotivo, em: settings.bloqueadoEm } : null });
export function resumeShop({ bloqueioGuardado: kept }, invoices, day) {
  const back = kept && (kept.origem !== "divida" || owesLate(invoices, day));
  return { ...(back ? blockedAs(kept.origem, kept.motivo, kept.em) : FREE), bloqueioGuardado: null };
}

/** A equipe confere um documento da empresa: ninguém publica nem aumenta lugares. O bloqueio, se houver, fala mais alto. Mesmo texto da API. */
export const CHECKING = { title: "A conta da empresa está em verificação", text: "Por enquanto não dá para publicar.", go: ["/empresa/configuracoes?topico=ajuda", "Falar com o suporte"] };
export const CHECKING_SAYS = `${CHECKING.title}. ${CHECKING.text} Se precisar, fale com o suporte.`;

/** Quem abriu a conta com procuração só publica e só aumenta lugares com ela aprovada. Mesmos textos da API, em documentos/procuracao.service.js. */
const NEEDS = "Para publicar ou aumentar lugares, ";
export const PROXY_SAYS = {
  falta: `${NEEDS}envie a procuração em Documentos. Ela vale quando a nossa equipe aprovar.`,
  convidado: `${NEEDS}a empresa precisa enviar a procuração em Documentos. Ela vale quando a nossa equipe aprovar.`,
  pedir: `${NEEDS}a empresa precisa enviar a procuração. Peça ao Responsável pela conta para enviar em Documentos.`,
  analise: `${NEEDS}espere a aprovação da procuração. Ela está em análise.`,
};
/** Demonstração: o estado acompanha o que a pessoa faz em Documentos, e a empresa não tem sócio, então os convidados também esperam. null quando pode publicar. `opener`: quem abriu a conta. */
export function proxyStop({ semProcuracao, documentos: { procuracao: estado }, quem, gestores }, opener = "g1") {
  if (semProcuracao?.texto) return semProcuracao; // com a API, o estado e o texto vêm prontos para quem entrou
  if (!semProcuracao || !["falta", "analise"].includes(estado)) return null;
  const guest = estado === "falta" && quem !== opener;
  return { estado, texto: PROXY_SAYS[!guest ? estado : gestores.find((g) => g.id === quem)?.papel === "dono" ? "convidado" : "pedir"] };
}

/**
 * Pagar só é a saída quando o bloqueio foi automático, por dívida. No da equipe, a fatura vencida (late) vem à parte.
 * { debt, late, reason, text, go: [endereço, nome] }. Com a API, o texto vem pronto em `contaBloqueio`, com as palavras do dia do bloqueio (ready).
 */
export function blockedWhy(invoices, settings, day) {
  const said = isBlocked(settings) && settings.contaBloqueio;
  if (said) return { debt: said.divida, late: said.vencida, reason: "", text: said.texto, go: [said.caminho, said.divida ? "Ver e pagar" : "Falar com o suporte"], ready: true };
  const late = owesLate(invoices, day), debt = byDebt(settings), says = configAt(settings.bloqueadoEm).bloqueio;
  if (debt && late) return { debt: true, late, reason: "", text: says.divida, go: ["/empresa/faturas?aba=fatura", "Ver e pagar"] };
  const why = (settings.contaMotivo || "").trim();
  const reason = why && !debt ? dot(why) : "";
  return { debt: false, late, reason, text: tidy(`${says.equipe.replace("{motivo}", () => reason && says.motivo.replace("{texto}", () => reason))} ${late ? says.vencida : ""}`), go: ["/empresa/configuracoes?topico=ajuda", "Falar com o suporte"] };
}

export const isBlocked = (settings) => settings.conta === "bloqueada";
/**
 * O que impede a empresa inteira de publicar agora, ou null. Um motivo só, o que fala mais alto. Todas as telas perguntam aqui:
 * a faixa explica, e nenhuma oferece Publicar. go: [endereço, nome] do próximo passo, se esta pessoa pode dar.
 */
export function publishStop(settings) {
  const owner = can(settings, "conta");
  if (settings.conta === "desativada") return { id: "desativada", title: "A conta está desativada", text: settings.contaMotivo || "Não dá para publicar missões novas." };
  if (settings.encerramentoPedidoEm) return { id: "encerrando", title: "A empresa está sendo encerrada", text: "Não dá para publicar nem adicionar saldo. As missões já publicadas continuam.", go: owner && ["/empresa/conta", "Desistir em Conta"] };
  if (isBlocked(settings)) return { id: "bloqueada", title: "Publicar está bloqueado", text: "O que já foi publicado continua." };
  if (settings.verificacao) return { id: "verificacao", ...CHECKING };
  const proxy = rules.PROXY_NEEDS_PAPER && proxyStop(settings);
  return proxy ? { id: "procuracao", title: proxy.estado === "analise" ? "A procuração está em análise" : "Falta a procuração", text: proxy.texto, go: proxy.estado === "suporte" ? CHECKING.go : owner && ["/empresa/documentos", "Abrir Documentos"] } : null;
}
/** Esta pessoa publica, e nada na empresa impede. É o que decide se a tela oferece Publicar. */
export const canPublish = (settings) => can(settings, "publicar") && !publishStop(settings);
