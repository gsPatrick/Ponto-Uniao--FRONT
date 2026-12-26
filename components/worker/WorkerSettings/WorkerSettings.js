"use client";
/** Configurações do aplicativo na área do autônomo. */
import { useRouter } from "next/navigation";
import { Notices } from "@/components/app/Settings/Extras";
import Settings from "@/components/app/Settings/Settings";
import TOPICS, { ELSEWHERE } from "@/components/app/Settings/topics";
import { resetCases, sharedCases, workerCases } from "@/components/app/Simulate/demo";
import useDemo from "@/hooks/useDemo";
import useSettings from "@/hooks/useSettings";
import { LIVE } from "@/lib/api";
import { notify } from "@/lib/notify";
import { issueOf, mineOf } from "@/lib/worker";
import { demoHold, demoIssue, demoPause, endPause, pauseOf, releaseHold, resetDemo, startEmpty, startFew, unconfirmed } from "@/services/missions";
import { demoMany } from "@/services/many";
import { getSettings, PERSON } from "@/services/settings";

const TOPS = { avisos: Notices };

export default function WorkerSettings() {
  const router = useRouter();
  const data = useDemo();
  const [settings, , store] = useSettings();
  const person = settings.apelido || PERSON;
  const go = (run) => () => { demoMany(false); run(getSettings().apelido || PERSON); router.push("/autonomo"); };
  const holds = (data.holds || []).filter((h) => h.stage !== "liberado");
  const forgot = mineOf(data.missions).some(({ m, me }) => ["sem-saida", "sem-entrada"].includes(m.id) && issueOf(m, me));
  const starts = [
    { id: "nova", name: "Conta nova", text: "Recém-aprovada, sem histórico.", run: go(startEmpty) },
    { id: "pouco", name: "Primeira semana", text: "Uma missão feita, uma nota e um Pix.", run: go(startFew) },
  ];
  const cases = [
    { id: "suspender", name: "Reservas suspensas", text: "O que acontece depois de uma falta.", on: !!pauseOf(data) && !unconfirmed(data), set: (on) => (on ? demoPause() : endPause()), href: "/autonomo/pausa" },
    { id: "esquecer", name: "Check-in esquecido", text: "Duas missões de ontem com problema.", on: forgot, run: demoIssue, href: "/autonomo" },
    { id: "reter", name: "Valor retido", text: "Um ganho fica em análise e não entra no Pix.", on: holds.length > 0, set: (on) => (on ? demoHold() : holds.forEach((h) => releaseHold(h.id))), href: "/autonomo/ganhos",
      off: data.next.items.length ? "" : "Esta conta ainda não tem um ganho para reter." },
    ...workerCases(settings, data),
    ...sharedCases("autonomo", store, settings),
  ];
  const reset = () => { resetDemo(); resetCases(); notify("Demonstração reiniciada."); };
  return <Settings topics={TOPICS} tops={TOPS} person={person} account="/autonomo/perfil" elsewhere={ELSEWHERE} demo={{ starts, cases, onReset: reset }} onDelete={LIVE ? () => {} : resetDemo} />;
}
