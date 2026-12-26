"use client";
/** AdminMissions: as missões de todas as lojas. O dia de hoje primeiro, com quem não chegou e onde falta gente. */
import { useMemo } from "react";
import { Blank, Filters, Head, List, Row, Sum } from "@/components/admin/Kit";
import useAdmin from "@/hooks/useAdmin";
import useFilters from "@/hooks/useFilters";
import { KIND_IDS, TABS, countText, daySummary, flagsOf, kindsOf, missionList, tabOf, whenOf } from "@/lib/admin/missions";
import { missoesNow, peopleOf } from "@/services/admin/missoes";
import MissionSheet from "./MissionSheet";

const NONE = { hoje: "Nenhuma missão hoje. Quando uma loja publicar para hoje, ela aparece aqui.", proximas: "Nenhuma missão marcada para os próximos dias.", passadas: "As missões que terminarem ficam aqui." };
const SAY = { hoje: "Missões hoje", proximas: "Próximas missões", passadas: "Missões passadas" };

export default function AdminMissions() {
  const all = useAdmin(missoesNow), f = useFilters({ tabs: TABS.map(([id]) => id), kinds: KIND_IDS }), { tab, query } = f;
  const mine = useMemo(() => all.filter((m) => tabOf(m) === tab), [all, tab]), kinds = kindsOf(tab, mine), kind = kinds.some(([id]) => id === f.kind) ? f.kind : "todas";
  const list = useMemo(() => missionList(all, { tab, kind, query }, peopleOf), [all, tab, kind, query]), one = f.open && all.find((m) => m.id === f.open);
  return (
    <>
      <Head title="Missões" text="Veja quem chegou, quem falta e onde ainda há lugar." />
      <Filters tabs={TABS} tab={tab} onTab={(t) => f.go(t)} kinds={mine.length ? kinds : []} kind={kind} onKind={(k) => f.go(tab, k)} />
      {list.length > 0 && <Sum label={SAY[tab]} value={list.length.toLocaleString("pt-BR")}>{daySummary(list)}</Sum>}
      {list.length || query ? (
        <List label="Lista de missões" search="Buscar loja ou pessoa" items={list} filters={f} row={(m) => <Row key={m.id} icon={m.semCheckin.length ? "bell" : "clock"} name={m.name} text={`${m.empresa.nome}, ${m.unidade.nome}`} flags={flagsOf(m)} mid={countText(m)} when={whenOf(m)} late={m.semCheckin.length > 0} onOpen={() => f.show(m.id)} />} />
      ) : mine.length ? <Blank action={{ name: "Ver todas", onClick: () => f.go(tab) }}>Nenhuma missão assim agora.</Blank> : <Blank>{NONE[tab]}</Blank>}
      {one && <MissionSheet key={one.id} m={one} team={peopleOf(one)} onClose={() => f.show(null)} />}
    </>
  );
}
