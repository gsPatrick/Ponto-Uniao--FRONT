"use client";
/** Configurações do aplicativo na área da empresa. */
import { useMemo } from "react";
import { useRouter } from "next/navigation";
import { NoticeTiles } from "@/components/app/Settings/Extras";
import Settings from "@/components/app/Settings/Settings";
import { resetCases, sharedCases } from "@/components/app/Simulate/demo";
import useSettings from "@/hooks/useSettings";
import { ACCESS, actor, can } from "@/lib/company";
import { notify } from "@/lib/notify";
import { emptyCompany, resetDemo } from "@/services/missions";
import { topicsFor, ELSEWHERE } from "./topics";

const NOTICES = [
  { id: "vagas", name: "Vagas perto do início", text: "Quando faltar gente a menos de 24 horas.", sample: "Faltam 2 pessoas para o Caixa de amanhã, 14h às 18h." },
  { id: "chegadas", name: "Chegadas", text: "Quando alguém fizer o check-in.", sample: "Caio chegou. Caixa, Vila Nova." },
  { id: "horas", name: "Horas para confirmar", text: "Quando uma missão terminar.", sample: "Confirme as horas de 3 pessoas. Limpeza, Centro." },
  { id: "faturas", name: "Faturas e limite", text: "Fatura aberta e limite do mês.", sample: "A fatura de novembro está em aberto." },
];
const TOPS = { avisos: () => <NoticeTiles list={NOTICES} /> };

export default function CompanySettings() {
  const [settings, , store] = useSettings();
  const router = useRouter();
  const owner = can(settings, "conta");
  const topics = useMemo(() => topicsFor(owner), [owner]);
  const elsewhere = useMemo(() => ELSEWHERE.filter((x) => !x.need || can(settings, x.need)), [settings]);
  const me = actor(settings);
  const starts = [{ id: "vazia", name: "Empresa nova", text: "Sem missões e sem faturas.", run: () => { emptyCompany(); router.push("/empresa/missoes"); } }];
  const cases = [
    { id: "bloquear", name: "Bloqueada por falta de pagamento", text: "Publicar para até a fatura ser paga.", on: settings.conta === "bloqueada", href: "/empresa/faturas",
      set: (on) => store.save({ conta: on ? "bloqueada" : "ativa", contaMotivo: "" }) },
    ...sharedCases("empresa", store, settings),
  ];
  const reset = () => { resetDemo(); resetCases(); notify("Demonstração reiniciada."); };
  return <Settings topics={topics} tops={TOPS} person={settings.nome} who={`${me.nome}, ${ACCESS[me.papel][0]}`} account="/empresa/conta" elsewhere={elsewhere} demo={{ starts, cases, onReset: reset }} onDelete={() => {}} />;
}
