"use client";
/** Configurações do aplicativo na área da empresa. */
import { useMemo } from "react";
import { useRouter } from "next/navigation";
import { NoticeTiles } from "@/components/app/Settings/Extras";
import Settings from "@/components/app/Settings/Settings";
import { companyCases, resetCases, sharedCases } from "@/components/app/Simulate/demo";
import LeaveSheet from "@/components/company/Leave/Leave";
import { moneyCases } from "@/components/company/CompanyBills/cases";
import useDemo from "@/hooks/useDemo";
import useSettings from "@/hooks/useSettings";
import { FREE, blockedAs, byDebt } from "@/lib/blocked";
import { ACCESS, SOON, actor, can } from "@/lib/company";
import { notify } from "@/lib/notify";
import { horas } from "@/lib/regras-texto/escrever";
import { demoMany } from "@/services/many";
import { emptyCompany, resetDemo } from "@/services/missions";
import { useRules } from "@/services/rules";
import { elsewhereFor, topicsFor } from "./topics";

/** limit: a pessoa vê o limite do mês, que é da empresa inteira. */
const notices = (billing, limit) => [
  { id: "vagas", name: "Lugares vazios perto do início", text: `Quando faltar gente a menos de ${horas(SOON)}.`, sample: "Faltam 2 pessoas para Operador de caixa, amanhã, 14h às 18h." },
  { id: "chegadas", name: "Chegadas", text: "Quando alguém fizer o check-in.", sample: "Caio chegou. Operador de caixa, Vila Nova." },
  { id: "horas", name: "Horas para confirmar", text: "Quando uma missão terminar.", sample: "Confirme as horas de 3 pessoas. Limpeza, Centro." },
  billing ? { id: "faturas", name: limit ? "Faturas e limite" : "Faturas", text: limit ? "Fatura aberta e limite do mês." : "Fatura aberta.", sample: "A fatura de novembro está em aberto." }
    : { id: "faturas", name: limit ? "Saldo e limite" : "Saldo", text: limit ? "Saldo acabando e limite do mês." : "Saldo acabando.", sample: "Saldo baixo. Unidade Centro. Recarregue para continuar publicando." },
];
function Notices() {
  const [settings] = useSettings();
  const { BILLING } = useRules().values, money = can(settings, "dinheiro");
  // Os avisos de dinheiro só saem para quem cuida dele.
  return <NoticeTiles list={notices(BILLING, money && !actor(settings).unidade).filter((n) => money || n.id !== "faturas")} />;
}
const TOPS = { avisos: Notices };
const SHEETS = { deixar: LeaveSheet };

export default function CompanySettings() {
  const [settings, , store] = useSettings();
  const data = useDemo();
  const router = useRouter();
  const owner = can(settings, "conta");
  const { BILLING } = useRules().values;
  const topics = useMemo(() => topicsFor(owner, BILLING), [owner, BILLING]);
  const elsewhere = useMemo(() => elsewhereFor(BILLING).filter((x) => !x.need || can(settings, x.need)), [settings, BILLING]);
  const me = actor(settings);
  const starts = [{ id: "vazia", name: "Empresa nova", text: BILLING ? "Sem missões e sem faturas." : "Sem missões e sem saldo.", run: () => { demoMany(false); emptyCompany(); router.push("/empresa/missoes"); } }];
  const cases = [
    ...(BILLING ? [{ id: "bloquear", name: "Bloqueada por falta de pagamento", text: "Publicar para até a fatura ser paga.", on: byDebt(settings), href: "/empresa/faturas",
      set: (on) => store.save(on ? blockedAs("divida") : FREE) }] : []),
    ...moneyCases(data, settings),
    ...companyCases(store, settings, data),
    ...sharedCases("empresa", store, settings),
  ];
  const reset = () => { resetDemo(); resetCases(); notify("Demonstração reiniciada."); };
  return <Settings topics={topics} tops={TOPS} sheets={SHEETS} person={settings.nome} who={`${me.nome}, ${ACCESS[me.papel][0]}`} account="/empresa/conta" elsewhere={elsewhere} demo={{ starts, cases, onReset: reset }} onDelete={() => {}} />;
}
