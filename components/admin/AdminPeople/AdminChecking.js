"use client";
/** AdminChecking: contas paradas por causa de um documento, e gestores sem a ligação com a empresa. */
import { useMemo } from "react";
import { Blank, Filters, Head, List, Row, Sum } from "@/components/admin/Kit";
import useAdmin from "@/hooks/useAdmin";
import useFilters from "@/hooks/useFilters";
import { oldest, waitOf } from "@/lib/admin/queues";
import { linkName } from "@/lib/admin/reasons";
import { has } from "@/lib/search";
import { cadastrosNow, dayOf } from "@/services/admin/cadastros";
import AlertSheet from "./AlertSheet";
import LinkSheet from "./LinkSheet";

const TABS = [["contas", "Contas"], ["gestores", "Gestores"], ["decididas", "Decididas"]];
const NONE = { contas: "Nenhuma conta em verificação. Quando você desconfiar de um documento, ela aparece aqui.", gestores: "Toda empresa tem a ligação dos gestores definida.", decididas: "O que você decidir fica aqui." };
const TELL = { contas: "Contas paradas até você decidir sobre um documento.", gestores: "Contas antigas não disseram se quem abriu é sócio ou procurador. Ninguém está parado por isso.", decididas: "Uma suspeita confirmada ainda pode ser liberada." };
export default function AdminChecking() {
  const { alertas, vinculos } = useAdmin(cadastrosNow), f = useFilters({ tabs: TABS.map(([id]) => id) }), { tab, query } = f;
  const all = useMemo(() => (tab === "contas" ? alertas.filter((x) => !x.feito) : tab === "gestores" ? vinculos.filter((x) => !x.feito) : [...alertas, ...vinculos].filter((x) => x.feito)).sort((a, b) => (tab === "decididas" ? b.decididoEm.localeCompare(a.decididoEm) : a.desde.localeCompare(b.desde))), [alertas, vinculos, tab]);
  const list = all.filter((x) => has(`${x.nome} ${x.empresa?.nome || ""}`, query)), one = f.open && [...alertas, ...vinculos].find((x) => x.id === f.open);
  const row = (x) => {
    const w = waitOf(x), link = !!x.gestor, end = x.feito && `${link ? linkName(x.vinculo) : x.situacao === "limpo" ? "Liberada" : "Suspeita confirmada"}, ${dayOf(x.decididoEm).toLowerCase()}`;
    return <Row key={x.id} name={x.nome} foto={x.foto} badge={link ? "team" : "shield"} text={link ? `${x.papel} em ${x.empresa.nome}` : `${x.area === "empresa" ? "Empresa" : "Autônomo"}. ${x.docNome}`} flags={link ? (x.procurador && !x.feito ? [["Disse que tem procuração", false]] : []) : [[x.nota, !x.feito]]} when={end || w.text} late={!x.feito && w.late} onOpen={() => f.show(x.id)} />;
  };
  return (
    <>
      <Head title="Verificação" text={TELL[tab]} />
      <Filters tabs={TABS} tab={tab} onTab={(t) => f.go(t)} />
      {list.length > 0 && <Sum art={{ contas: "escudo", gestores: "pessoas", decididas: "feito" }[tab]} label={{ contas: "Contas em verificação", gestores: "Gestores sem ligação definida", decididas: "Já decididas" }[tab]} value={list.length.toLocaleString("pt-BR")}>{tab !== "decididas" && oldest(list)}</Sum>}
      {list.length || query ? <List label="Verificação" items={list} filters={f} row={row} /> : <Blank done={tab !== "decididas"}>{NONE[tab]}</Blank>}
      {one && (one.gestor ? <LinkSheet key={one.id} item={one} onClose={() => f.show(null)} /> : <AlertSheet key={one.id} item={one} onClose={() => f.show(null)} />)}
    </>
  );
}
