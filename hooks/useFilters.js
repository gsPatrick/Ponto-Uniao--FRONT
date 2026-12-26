"use client";
/**
 * Aba, filtro e item aberto de uma página do admin, sempre no endereço: voltar, atualizar e os links do Início caem no mesmo lugar.
 *   const f = useFilters({ tabs: ["fazer", "feitos"], kinds: ["todos", "semana"] });   // o primeiro de cada é o padrão
 *   f.tab, f.kind, f.query, f.open   f.go(aba, filtro)   f.search(texto)   f.show(id)
 * Endereço: ?aba=feitos&tipo=semana&abrir=id
 */
import { useEffect, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";

export default function useFilters({ tabs = [""], kinds = ["todos"] } = {}) {
  const params = useSearchParams(), path = usePathname(), wantTab = params.get("aba"), wantKind = params.get("tipo"), wantOpen = params.get("abrir");
  const read = () => ({ tab: tabs.includes(wantTab) ? wantTab : tabs[0], kind: kinds.includes(wantKind) ? wantKind : kinds[0], open: wantOpen });
  const [at, setAt] = useState(read), [query, search] = useState("");
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { setAt(read()); }, [wantTab, wantKind, wantOpen]);
  const put = (next) => {
    setAt(next);
    const q = new URLSearchParams({ ...(next.tab !== tabs[0] && { aba: next.tab }), ...(next.kind !== kinds[0] && { tipo: next.kind }), ...(next.open && { abrir: next.open }) }).toString();
    window.history.replaceState(null, "", path + (q ? `?${q}` : ""));
  };
  return { ...at, query, search, key: `${at.tab}|${at.kind}|${query}`, go: (tab, kind = kinds[0]) => put({ tab, kind, open: null }), show: (id) => put({ ...at, open: id }) };
}
