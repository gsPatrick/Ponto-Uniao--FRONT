/** Encerrar a empresa: o que impede, o que falta acertar e o dinheiro da saída. Mesmos ids e textos da API. */
import { hoursUntil, isOver, today } from "@/lib/missions";
import { blockedWhy } from "@/lib/blocked";
import { shownBills } from "@/lib/bills";
import { BILLING } from "@/lib/rules";
import { isChecking } from "@/lib/topup";
import { ownMissions } from "@/lib/company";

export const CLOSE_WORD = "ENCERRAR";
/** Impedem até de pedir; as outras só fazem esperar. */
const STOP = ["missao", "horas"];
const TEXT = {
  bloqueada: "",
  desativada: "A conta está desativada. Ela fica inativada até a nossa equipe concluir a análise.",
  verificacao: "A conta da empresa está em verificação. O encerramento termina quando a nossa equipe concluir.",
  missao: "A empresa tem missão publicada ou em andamento.",
  horas: "Há horas esperando a confirmação da empresa.",
  contestacao: "Uma contestação de fatura ainda está em análise.",
  credito: "A empresa tem crédito de contestação a receber. O suporte devolve o valor.",
  fatura: "Há fatura em aberto.",
  saldo: "A empresa ainda tem saldo. O suporte devolve o valor.",
  recarga: "Uma recarga ainda espera a nossa conferência.",
};
/** Onde a pessoa resolve cada uma. Sem endereço, quem resolve é a nossa equipe. */
const GO = {
  missao: ["/empresa/missoes", "Ver missões"], horas: ["/empresa/missoes?aba=conferir", "Conferir horas"],
  fatura: ["/empresa/faturas?aba=fatura", "Ver e pagar"],
  contestacao: ["/empresa/faturas?aba=fatura", "Ver contestação"], recarga: ["/empresa/faturas?aba=saldo", "Ver recarga"],
};
const waits = (m, p) => p.status === "analise" || (p.status === "presente" && isOver(m)) || (p.status === "finalizada" && !p.hoursOk);

/** { situacao: "nenhum" | "pedido", pedidoEm, pendencias: [{ id, texto, go }], impede, podePedir, devolver, pagar } */
export function closingOf({ missions, company }, s) {
  const list = ownMissions(missions, s.unidades).filter((m) => !m.canceled);
  const open = shownBills(company.invoices, today()).filter((f) => f.status !== "Paga");
  const why = blockedWhy(company.invoices, s, today());
  const wallet = Object.values(company.wallet || {});
  const credit = s.contestadas.filter((c) => BILLING && c.credito && !c.usado).reduce((t, c) => t + c.credito, 0);
  const has = {
    [s.conta]: s.conta in TEXT,
    verificacao: s.verificacao && s.conta === "ativa",
    missao: list.some((m) => hoursUntil(m) + m.hours > 0),
    horas: list.some((m) => m.people.some((p) => waits(m, p))),
    contestacao: BILLING && s.contestadas.some((c) => (c.situacao || "analise") === "analise"),
    credito: credit > 0,
    fatura: open.length > 0,
    saldo: wallet.some(Boolean),
    recarga: (company.recargas || []).some(isChecking),
  };
  const pendencias = Object.keys(has).filter((id) => has[id]).map((id) => (id === "bloqueada" ? { id, texto: why.text, go: why.go } : { id, texto: TEXT[id], go: GO[id] }));
  const impede = pendencias.filter((p) => STOP.includes(p.id));
  return {
    situacao: s.encerramentoPedidoEm ? "pedido" : "nenhum", pedidoEm: s.encerramentoPedidoEm, pendencias, impede, podePedir: !impede.length,
    devolver: Math.max(0, wallet.reduce((t, v) => t + v, credit)), pagar: open.reduce((t, f) => t + f.total, 0),
  };
}
