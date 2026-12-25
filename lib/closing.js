/** Encerrar a empresa: o que impede, o que falta acertar e o dinheiro da saída. Mesmos ids e textos da API. */
import { hoursUntil, isOver } from "@/lib/missions";
import { ownMissions } from "@/lib/company";

export const CLOSE_WORD = "ENCERRAR";
/** Impedem até de pedir; as outras só fazem esperar. */
const STOP = ["missao", "horas"];
const TEXT = {
  bloqueada: "A conta está bloqueada. Pague as faturas vencidas.",
  desativada: "A conta está desativada. Ela fica inativada até a nossa equipe concluir a análise.",
  missao: "A empresa tem missão publicada ou em andamento.",
  horas: "Há horas esperando a confirmação da empresa.",
  contestacao: "Uma contestação de fatura ainda está em análise.",
  credito: "A empresa tem crédito de contestação a receber. O suporte devolve o valor.",
  fatura: "Há fatura em aberto.",
  saldo: "A empresa ainda tem saldo. O suporte devolve o valor.",
};
/** Onde a pessoa resolve cada uma. Sem endereço, quem resolve é a nossa equipe. */
export const GO = {
  missao: ["/empresa/missoes", "Ver missões"], horas: ["/empresa/missoes?aba=conferir", "Conferir horas"],
  fatura: ["/empresa/faturas?aba=fatura", "Ver e pagar"], bloqueada: ["/empresa/faturas?aba=fatura", "Ver e pagar"],
  contestacao: ["/empresa/faturas?aba=fatura", "Ver contestação"],
};
const waits = (m, p) => p.status === "analise" || (p.status === "presente" && isOver(m)) || (p.status === "finalizada" && !p.hoursOk);

/** { situacao: "nenhum" | "pedido", pedidoEm, pendencias: [{ id, texto }], impede, podePedir, devolver, pagar } */
export function closingOf({ missions, company }, s) {
  const list = ownMissions(missions, s.unidades).filter((m) => !m.canceled);
  const open = company.invoices.filter((f) => f.status !== "Paga");
  const wallet = Object.values(company.wallet || {});
  const credit = s.contestadas.filter((c) => c.credito && !c.usado).reduce((t, c) => t + c.credito, 0);
  const has = {
    [s.conta]: s.conta in TEXT,
    missao: list.some((m) => hoursUntil(m) + m.hours > 0),
    horas: list.some((m) => m.people.some((p) => waits(m, p))),
    contestacao: s.contestadas.some((c) => (c.situacao || "analise") === "analise"),
    credito: credit > 0,
    fatura: open.length > 0,
    saldo: wallet.some(Boolean),
  };
  const pendencias = Object.keys(has).filter((id) => has[id]).map((id) => ({ id, texto: TEXT[id] }));
  const impede = pendencias.filter((p) => STOP.includes(p.id));
  return {
    situacao: s.encerramentoPedidoEm ? "pedido" : "nenhum", pedidoEm: s.encerramentoPedidoEm, pendencias, impede, podePedir: !impede.length,
    devolver: Math.max(0, wallet.reduce((t, v) => t + v, credit)), pagar: open.reduce((t, f) => t + f.total, 0),
  };
}
