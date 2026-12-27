"use client";
/** AdminCases: o que a loja e a pessoa não resolveram sozinhas. Horas, entradas negadas, justificativas e faltas marcadas por engano. */
import { useMemo } from "react";
import { Blank, Filters, Head, List, Row, Sum } from "@/components/admin/Kit";
import useAdmin from "@/hooks/useAdmin";
import useFilters from "@/hooks/useFilters";
import { CASE, CASE_KINDS, caseList, caseMatches, casePlace, resultText } from "@/lib/admin/missions";
import { ago, oldest, waitOf } from "@/lib/admin/queues";
import { dayShort } from "@/lib/missions";
import { casosNow, faltasNow } from "@/services/admin/missoes";
import CaseSheet from "./CaseSheet";
import UndoSheet from "./UndoSheet";

const NONE = { fazer: "Nenhum caso para decidir. Quando a loja e a pessoa não concordarem, o caso aparece aqui.", feitos: "O que você decidir fica aqui, com o motivo.", faltas: "Nenhuma falta registrada." };

export default function AdminCases() {
  const all = useAdmin(casosNow), missed = useAdmin(faltasNow), f = useFilters({ tabs: ["fazer", "feitos", "faltas"], kinds: CASE_KINDS.map(([id]) => id) }), { tab, kind, query } = f, absent = tab === "faltas";
  const [open, done] = useMemo(() => [caseList(all, false), caseList(all, true)], [all]), base = absent ? missed : tab === "feitos" ? done : open;
  const list = base.filter((x) => (absent || kind === "todos" || x.tipo === kind) && caseMatches(x, query));
  const one = f.open && [...open, ...done].find((x) => x.id === f.open), gone = f.open && !one && missed.find((x) => x.id === f.open), close = () => f.show(null);
  const when = (x) => (absent ? { text: `Marcada ${ago(x.marcadaEm)}` } : x.feito ? { text: `Decidido ${ago(x.decididoEm)}` } : waitOf(x));
  return (
    <>
      <Head title="Para decidir" text={absent ? "A loja marcou falta por engano? Desfaça aqui, mesmo depois do prazo dela." : "Ouça os dois lados e decida. Cada um recebe a resposta com o motivo."} />
      <Filters tabs={[["fazer", "Abertos", open.length], ["feitos", "Decididos"], ["faltas", "Faltas"]]} tab={tab} onTab={(t) => f.go(t)} kinds={absent || !base.length ? [] : CASE_KINDS.map(([id, name]) => [id, name, base.filter((x) => id === "todos" || x.tipo === id).length])} kind={kind} onKind={(k) => f.go(tab, k)} />
      {list.length > 0 && <Sum art={{ fazer: "balanca", feitos: "feito", faltas: "falhou" }[tab]} label={{ fazer: "Casos abertos", feitos: "Casos decididos", faltas: "Faltas registradas" }[tab]} value={list.length.toLocaleString("pt-BR")}>{tab === "fazer" && oldest(list)}</Sum>}
      {list.length || query ? (
        <List label={absent ? "Lista de faltas" : "Lista de casos"} search="Buscar pessoa ou loja" items={list} filters={f} row={(x) => (
          <Row key={x.id} name={x.nome} foto={x.foto} badge={absent ? "calendar" : { horas: "clock", entrada: "block", falta: "calendar" }[x.tipo]} text={absent ? casePlace(x) : `${CASE[x.tipo]}. ${casePlace(x)}`} flags={!absent && x.feito ? [[resultText(x), true]] : absent && x.suspensao ? [["Sem poder reservar", true]] : []} mid={[x.mission.name, x.mission.date && dayShort(x.mission.date)].filter(Boolean).join(", ")} when={when(x).text} late={when(x).late} onOpen={() => f.show(x.id)} />
        )} />
      ) : base.length ? <Blank action={{ name: "Ver todos", onClick: () => f.go(tab) }}>Nenhum caso deste tipo agora.</Blank> : <Blank done={tab === "fazer"}>{NONE[tab]}</Blank>}
      {one && <CaseSheet key={one.id} x={one} onClose={close} />}
      {gone && <UndoSheet key={gone.id} f={gone} onClose={close} />}
    </>
  );
}
