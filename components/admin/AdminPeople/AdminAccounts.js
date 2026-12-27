"use client";
/** AdminAccounts: todas as contas de uma área. A linha diz como a conta está; tocar abre a ficha inteira. */
import { useMemo } from "react";
import { Blank, Filters, Head, List, Row, Sum } from "@/components/admin/Kit";
import useAdmin from "@/hooks/useAdmin";
import useFilters from "@/hooks/useFilters";
import { LIVE } from "@/lib/api";
import { KINDS, byName, done, since, stateOf } from "@/lib/admin/accounts";
import { count } from "@/lib/missions";
import { brl } from "@/lib/themes";
import { has } from "@/lib/search";
import { excluidasNow, excluidasTotal, semExcluidas } from "@/services/admin/acessos";
import { empresasNow, pessoasNow, totalOf } from "@/services/admin/contas";
import AccountSheet from "./AccountSheet";
import GoneSheet from "./GoneSheet";
import styles from "./People.module.css";

const balance = (c) => { const v = c.unidades.reduce((t, u) => t + Math.round(u.value * 100), 0) / 100; return v < 0 ? `−\u00a0${brl(-v)}` : brl(v); };
const SAYS = {
  autonomo: ["Autônomos", "Quem trabalha pelo Ponto União. Toque em alguém para ver a ficha.", "Buscar pelo nome ou cidade", "Quando você aprovar o primeiro cadastro, a pessoa aparece aqui."],
  empresa: ["Empresas", "Quem publica missões. Toque em uma para ver a ficha.", "Buscar pelo nome ou cidade", "Quando você aprovar o primeiro cadastro, a empresa aparece aqui."],
};
/** O id da API não diz a área: só abre a conta que está na lista desta página. */
const inList = (list, id) => /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id || "") && list.some((c) => c.id === id);
export default function AdminAccounts({ area }) {
  const shop = area === "empresa", all = useAdmin(shop ? empresasNow : pessoasNow), goneCount = useAdmin(excluidasTotal), kinds = KINDS[area], f = useFilters({ kinds: [...kinds.map(([id]) => id), ...(shop ? [] : ["excluidas"])] }), { kind, query } = f, [title, text, search, none] = SAYS[area], total = totalOf(area);
  const gone = kind === "excluidas", out = useAdmin(gone && !shop ? excluidasNow : semExcluidas);
  const list = useMemo(() => gone ? out.filter((c) => has(`${c.nome} ${c.codigo}`, query)) : all.filter((c) => kinds.find(([id]) => id === kind)[2](c) && has(`${c.nome} ${c.cidade || ""}`, query)).sort(byName), [all, gone, out, kind, kinds, query]);
  const row = (c) => { const [state, hot] = stateOf(c); return <Row key={c.id} name={c.nome} foto={c.foto} text={[c.cidade, shop && count(c.unidades.length, "unidade", "unidades")].filter(Boolean).join(". ")} flags={state === "Ativa" ? [] : [[state, hot]]} when={shop ? (c.modo === "saldo" ? `Saldo ${balance(c)}` : "Paga por fatura") : done(c.missoesFeitas)} onOpen={() => f.show(c.id)} />; };
  const goneRow = (c) => <Row key={c.id} name={c.nome} text={`Código ${c.codigo}`} when={`Excluída em ${since(c.excluidaEm)}`} onOpen={() => f.show(c.id)} />;
  return (
    <>
      <Head title={title} text={text} />
      <Filters kinds={all.length ? [...kinds.map(([id, name, test]) => [id, name, id === "todos" ? total : all.filter(test).length]), ...(!shop && goneCount ? [["excluidas", "Excluídos", gone && out.length ? out.length : goneCount]] : [])] : []} kind={kind} onKind={(k) => f.go(f.tab, k)} />
      {list.length > 0 && <Sum label={kind === "todos" && !query.trim() ? title : [...kinds, ["excluidas", "Excluídos"]].find(([id]) => id === kind)?.[1]} value={(kind === "todos" && !query.trim() ? total : list.length).toLocaleString("pt-BR")}>{gone ? "Quem já excluiu a conta. Não entra na conta de Todos." : `A mesma ${shop ? "empresa" : "pessoa"} pode estar em mais de um grupo.`}{!gone && total > all.length && <> {LIVE ? "A lista" : "A demonstração"} abre {all.length.toLocaleString("pt-BR")} de {total.toLocaleString("pt-BR")}. Os outros números são só destas.</>}</Sum>}
      {list.length || query ? <List label={title} search={gone ? "Buscar pelo código" : search} items={list} filters={f} row={gone ? goneRow : row} />
        : gone && !out.length && goneCount ? null /* a lista ainda vem: não diz que não há ninguém */ : all.length ? <Blank action={{ name: shop ? "Ver todas" : "Ver todos", onClick: () => f.go(f.tab) }}>{shop ? "Nenhuma empresa assim agora." : "Ninguém assim agora."}</Blank> : <Blank>{none}</Blank>}
      {!shop && (/^x\d+$/.test(f.open || "") || inList(out, f.open)) && <GoneSheet key={f.open} id={f.open} onClose={() => f.show(null)} />}
      {f.open && ((/^[pe]\d+$/.test(f.open) && (f.open[0] === "e") === shop) || inList(all, f.open)) && <AccountSheet key={f.open} id={f.open} onClose={() => f.show(null)} />}
    </>
  );
}
