"use client";
/** AdminCommunity: o que foi denunciado, o que espera aprovação e quem pediu para rever. */
import { useMemo } from "react";
import { Blank, Filters, Head, List, Row } from "@/components/admin/Kit";
import useAdmin from "@/hooks/useAdmin";
import useFilters from "@/hooks/useFilters";
import { KINDS, TABS, inTab, postList, whatOf, whyHere } from "@/lib/admin/community";
import { ago, waitOf } from "@/lib/admin/queues";
import { postsNow } from "@/services/admin/comunidade";
import PostSheet from "./PostSheet";
import styles from "./AdminCommunity.module.css";

const NONE = { fazer: "Nada para decidir. Uma denúncia ou uma publicação nova aparece aqui.", fora: "Nada fora do ar. O que você tirar fica guardado aqui, e dá para devolver." };
export default function AdminCommunity() {
  const all = useAdmin(postsNow), f = useFilters({ tabs: TABS.map(([id]) => id), kinds: KINDS.map(([id]) => id) }), { tab, kind, query } = f;
  const here = useMemo(() => all.filter((x) => inTab(x, tab)), [all, tab]), list = useMemo(() => postList(all, { tab, kind, query }), [all, tab, kind, query]), one = f.open && all.find((x) => x.id === f.open);
  return (
    <>
      <Head title="Comunidade" text="Leia e decida o que fica no ar. Quem denunciou nunca aparece, nem para você." />
      <Filters tabs={TABS} tab={tab} onTab={(t) => f.go(t)} kinds={tab === "fazer" && here.length ? KINDS.map(([id, name, test]) => [id, name, here.filter(test).length]) : []} kind={kind} onKind={(k) => f.go(tab, k)} />
      {list.length || query ? <List label="Publicações" search="Buscar por nome ou texto" items={list} filters={f} row={(x) => { const w = waitOf(x), out = tab === "fora"; return (
        <Row key={x.id} name={x.nome} foto={x.rosto} text={<span className={styles.two}>{x.texto || "Perfil na Comunidade"}</span>} flags={[[x.foto ? `${whatOf(x)} com foto` : whatOf(x)]]} mid={out && x.motivo ? x.motivo : x.denuncias.length ? <strong>{whyHere(x)}</strong> : whyHere(x)} when={out ? `Saiu ${ago(x.mudouEm || x.desde)}` : w.text} late={!out && w.late} onOpen={() => f.show(x.id)} />
      ); }} /> : here.length ? <Blank action={{ name: "Ver tudo", onClick: () => f.go(tab) }}>Nada deste tipo agora.</Blank> : <Blank done={tab === "fazer"}>{NONE[tab]}</Blank>}
      {one && <PostSheet key={one.id} post={one} onClose={() => f.show(null)} />}
    </>
  );
}
