"use client";
/** AdminMissions: as missões de todas as lojas. O dia de hoje primeiro, com quem não chegou e onde falta gente. */
import { useMemo } from "react";
import RoleArt from "@/components/atoms/RoleArt/RoleArt";
import { Blank, Filters, Head, List, Seats, Sum, Tile } from "@/components/admin/Kit";
import useAdmin from "@/hooks/useAdmin";
import useFilters from "@/hooks/useFilters";
import useLong from "@/hooks/useLong";
import { KIND_IDS, TABS, countText, daySummary, filledIn, kindsOf, lateFlags, missionList, pastSummary, roleOf, stateTag, tabOf, whenOf } from "@/lib/admin/missions";
import { brl } from "@/lib/themes";
import { missoesNow, pastNow, peopleOf } from "@/services/admin/missoes";
import Day from "./Day";
import MissionSheet from "./MissionSheet";

const NONE = { hoje: "Nenhuma missão hoje. Quando uma loja publicar para hoje, ela aparece aqui.", proximas: "Nenhuma missão marcada para os próximos dias.", passadas: "As missões que terminarem ficam aqui." };
const ART = { hoje: "dia", proximas: "espera", passadas: "feito" };
const SAY = { hoje: "Missões hoje", proximas: "Próximas missões", passadas: "Missões passadas" };

export default function AdminMissions() {
  const all = useAdmin(missoesNow), f = useFilters({ tabs: TABS.map(([id]) => id), kinds: KIND_IDS }), { tab, query } = f, past = useLong(pastNow, f.kind, query, tab === "passadas");
  const mine = useMemo(() => all.filter((m) => tabOf(m) === tab), [all, tab]), kinds = past ? kindsOf(tab, []).map(([id, name]) => [id, name, past.todas[id] ?? 0]) : kindsOf(tab, mine), any = past ? past.todas.todas > 0 : mine.length > 0, kind = kinds.some(([id]) => id === f.kind) ? f.kind : "todas";
  const near = useMemo(() => missionList(all, { tab, kind, query }, peopleOf), [all, tab, kind, query]), list = past ? past.itens : near, one = f.open && (all.find((m) => m.id === f.open) ?? past?.known(f.open));
  return (
    <>
      <Head title="Missões" text="Veja quem chegou, quem falta e onde ainda há lugar." />
      <Filters tabs={TABS} tab={tab} onTab={(t) => f.go(t)} kinds={any ? kinds : []} kind={kind} onKind={(k) => f.go(tab, k)} />
      {list.length > 0 && <Sum art={ART[tab]} label={SAY[tab]} more={tab === "hoje" && <Day list={list} />} value={list.length.toLocaleString("pt-BR")}>{past ? pastSummary(past.resumo) : daySummary(list)}</Sum>}
      {list.length || query ? (
        <List label="Lista de missões" search="Buscar loja ou pessoa" items={list} filters={f} tiles row={(m) => <Tile key={m.id} art={<RoleArt role={roleOf(m)} />} quiet={["encerrada", "cancelada"].includes(m.state)} name={m.name} text={`${m.empresa.nome}, ${m.unidade.nome}`} lines={[["clock", whenOf(m)]]} flags={lateFlags(m)} foot={m.rate * m.hours > 0 && <><strong>{brl(m.rate * m.hours)}</strong>por pessoa</>} state={stateTag(m)} onOpen={() => f.show(m.id)}><Seats of={m.seats} filled={filledIn(m)} text={countText(m)} /></Tile>} />
      ) : any ? <Blank action={{ name: "Ver todas", onClick: () => f.go(tab) }}>Nenhuma missão assim agora.</Blank> : <Blank>{NONE[tab]}</Blank>}
      {one && <MissionSheet key={one.id} m={one} team={peopleOf(one)} onClose={() => f.show(null)} />}
    </>
  );
}
