/** Situações do dinheiro e do acesso da empresa para Simular. data: useDemo(); settings: useSettings(). */
import { demoLate, demoSplit, demoTopUps, demoWaiting, answerContest } from "@/services/billing";
import { owesLate } from "@/lib/bills";
import { FREE, blockedAs, byDebt } from "@/lib/blocked";
import { BILLING } from "@/lib/rules";
import { companyStore } from "@/services/settings";
import { demoLateInvite, hasLateInvite } from "@/services/company";

const BILLS = "/empresa/faturas?aba=fatura";
const situation = (c) => c.situacao || "analise";

/** Quem bloqueou, e se há fatura vencida: os textos de lib/blocked.js. */
const blockBy = (origem, late) => (on) => { demoLate(on && late); companyStore.save(on ? blockedAs(origem, origem === "equipe" ? "Pedido do Responsável em análise" : "") : FREE); };

export function moneyCases({ company, day }, settings) {
  const open = company.invoices.filter((f) => f.status !== "Paga");
  const asked = settings.contestadas.some((c) => situation(c) === "analise");
  const team = settings.conta === "bloqueada" && !byDebt(settings), late = owesLate(company.invoices, day), old = company.invoices.some((f) => f.status !== "Paga");
  return [
    { id: "bloqueio-equipe", name: "Bloqueada pela equipe", text: "Sem fatura vencida. Mostra o motivo e o suporte.", on: team && !late, href: "/empresa/nova", set: blockBy("equipe", false) },
    ...(old ? [{ id: "bloqueio-equipe-fatura", name: "Pela equipe, com fatura vencida", text: "Pagar a fatura não libera a conta.", on: team && late, href: BILLS, set: blockBy("equipe", true) }] : []),
    ...(!BILLING && old ? [{ id: "bloqueio-fatura", name: "Bloqueada por fatura antiga", text: "A empresa usa saldo, e ainda deve uma fatura de antes.", on: byDebt(settings) && late, href: BILLS, set: blockBy("divida", true) }] : []),
    ...(BILLING && open.length ? [
      { id: "espera", name: "Boleto já pago", text: "Outro gestor informou, e o banco ainda não confirmou.", on: open.some((f) => f.cobranca?.informadaEm), href: BILLS, set: demoWaiting },
      { id: "vencida", name: "Fatura vencida", text: "O prazo passou, e a conta ainda não foi bloqueada.", on: open.some((f) => f.vencimento), href: BILLS, set: demoLate },
    ] : []),
    ...(BILLING && (open.length || company.junta) ? [{ id: "separadas", name: "Uma fatura por unidade", text: "A fatura em aberto se divide entre as unidades.", on: !!company.junta, href: BILLS, set: demoSplit }] : []),
    ...(settings.unidades.length ? [{ id: "recargas", name: "Recargas", text: "Uma em cada situação: em conferência, confirmada, recusada, vencida e outras.", on: (company.recargas || []).some((r) => r.id.startsWith("demo-")), href: "/empresa/faturas?aba=saldo", set: demoTopUps }] : []),
    ...(BILLING && asked ? [
      { id: "aceita", name: "Contestação aceita", text: "A equipe concorda, e o valor vira crédito.", on: false, href: BILLS, set: () => answerContest(true) },
      { id: "negada", name: "Contestação não aceita", text: "A equipe responde com o motivo.", on: false, href: BILLS, set: () => answerContest(false) },
    ] : []),
    { id: "convite", name: "Convite vencido", text: "Um gestor que não entrou a tempo.", on: hasLateInvite(settings), href: "/empresa/conta?aba=gestores", set: demoLateInvite },
  ];
}
