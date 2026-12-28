"use client";
/**
 * Aba, filtro e item aberto de uma página do admin, sempre no endereço: voltar, atualizar e os links do Início caem no mesmo lugar.
 *   const f = useFilters({ tabs: ["fazer", "feitos"], kinds: ["todos", "semana"] });   // o primeiro de cada é o padrão
 *   f.tab, f.kind, f.query, f.open   f.go(aba, filtro)   f.search(texto)   f.show(id)
 * sides: uma separação acima das abas, em f.side; f.turn(lado) troca e volta à primeira aba. No endereço, ?origem=
 * Endereço: ?aba=feitos&tipo=semana&abrir=id
 */
import { useEffect, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";

export default function useFilters({ tabs = [""], kinds = ["todos"], sides = [""] } = {}) {
  const params = useSearchParams(), path = usePathname(), wantTab = params.get("aba"), wantKind = params.get("tipo"), wantOpen = params.get("abrir"), wantSide = params.get("origem");
  const read = () => ({ tab: tabs.includes(wantTab) ? wantTab : tabs[0], kind: kinds.includes(wantKind) ? wantKind : kinds[0], side: sides.includes(wantSide) ? wantSide : sides[0], open: wantOpen });
  const [at, setAt] = useState(read), [query, search] = useState("");
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { setAt(read()); }, [wantTab, wantKind, wantOpen, wantSide]);
  const put = (next) => {
    setAt(next);
    const q = new URLSearchParams({ ...(next.side !== sides[0] && { origem: next.side }), ...(next.tab !== tabs[0] && { aba: next.tab }), ...(next.kind !== kinds[0] && { tipo: next.kind }), ...(next.open && { abrir: next.open }) }).toString();
    window.history.replaceState(null, "", path + (q ? `?${q}` : ""));
  };
  return { ...at, query, search, key: `${at.side}|${at.tab}|${at.kind}|${query}`, go: (tab, kind = kinds[0]) => put({ ...at, tab, kind, open: null }), turn: (side) => put({ side, tab: tabs[0], kind: kinds[0], open: null }), show: (id) => put({ ...at, open: id }) };
}
