"use client";
/** AdminCommunity: o que foi denunciado, o que espera aprovação e quem pediu para rever. */
import { useMemo } from "react";
import Avatar from "@/components/atoms/Avatar/Avatar";
import { Blank, Filters, Head, List, Sum, Tile } from "@/components/admin/Kit";
import useAdmin from "@/hooks/useAdmin";
import useFilters from "@/hooks/useFilters";
import { KINDS, TABS, inTab, postList, whatOf, whyHere } from "@/lib/admin/community";
import { ago, oldest, waitOf } from "@/lib/admin/queues";
import { postsNow } from "@/services/admin/comunidade";
import PostSheet from "./PostSheet";

const NONE = { fazer: "Nada para decidir. Uma denúncia ou uma publicação nova aparece aqui.", fora: "Nada fora do ar. O que você tirar fica guardado aqui, e dá para devolver." };
export default function AdminCommunity() {
  const all = useAdmin(postsNow), f = useFilters({ tabs: TABS.map(([id]) => id), kinds: KINDS.map(([id]) => id) }), { tab, kind, query } = f;
  const here = useMemo(() => all.filter((x) => inTab(x, tab)), [all, tab]), list = useMemo(() => postList(all, { tab, kind, query }), [all, tab, kind, query]), one = f.open && all.find((x) => x.id === f.open);
  return (
    <>
      <Head title="Comunidade" text="Leia e decida o que fica no ar. Quem denunciou nunca aparece, nem para você." />
      <Filters tabs={TABS} tab={tab} onTab={(t) => f.go(t)} kinds={tab === "fazer" && here.length ? KINDS.map(([id, name, test]) => [id, name, here.filter(test).length]) : []} kind={kind} onKind={(k) => f.go(tab, k)} />
      {list.length > 0 && <Sum art={tab === "fazer" ? "u" : "falhou"} label={tab === "fazer" ? "Para decidir" : "Fora do ar"} value={list.length.toLocaleString("pt-BR")}>{tab === "fazer" && oldest(list)}</Sum>}
      {list.length || query ? <List label="Publicações" search="Buscar por nome ou texto" items={list} filters={f} tiles row={(x) => { const w = waitOf(x), out = tab === "fora"; return (
        <Tile key={x.id} face={<Avatar name={x.nome} src={x.rosto} />} name={x.nome} text={x.foto ? `${whatOf(x)} com foto` : whatOf(x)} quote={x.texto || "Perfil na Comunidade"} lines={[["clock", out ? `Saiu ${ago(x.mudouEm || x.desde)}` : w.text, !out && w.late]]} state={[out && x.motivo ? x.motivo : whyHere(x), !out && x.denuncias.length ? "alerta" : ""]} onOpen={() => f.show(x.id)} />
      ); }} /> : here.length ? <Blank action={{ name: "Ver tudo", onClick: () => f.go(tab) }}>Nada deste tipo agora.</Blank> : <Blank done={tab === "fazer"}>{NONE[tab]}</Blank>}
      {one && <PostSheet key={one.id} post={one} onClose={() => f.show(null)} />}
    </>
  );
}
