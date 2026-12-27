"use client";
/** AdminPapers: documentos trocados ou pedidos depois do cadastro, e carteiras de trabalho. */
import { useMemo, useState } from "react";
import Button from "@/components/atoms/Button/Button";
import { Blank, Filters, Head, List, Row, Sum } from "@/components/admin/Kit";
import useAdmin from "@/hooks/useAdmin";
import useFilters from "@/hooks/useFilters";
import { oldest, waitOf } from "@/lib/admin/queues";
import { dayShort } from "@/lib/missions";
import { has } from "@/lib/search";
import { askedAll, cadastrosNow, dayOf } from "@/services/admin/cadastros";
import { jobName } from "@/services/admin/demoContas";
import AskPaper from "./AskPaper";
import PaperSheet from "./PaperSheet";
import styles from "./People.module.css";

const TABS = [["fazer", "Para conferir"], ["feitos", "Conferidos"]];
const KINDS = [["todos", "Todos", () => true], ["pessoa", "De autônomos", (x) => x.tipo === "documento" && x.area === "autonomo"], ["empresa", "De empresas", (x) => x.area === "empresa"], ["carteira", "Carteiras de trabalho", (x) => x.tipo === "carteira"]];
export default function AdminPapers() {
  const { documentos, carteiras } = useAdmin(cadastrosNow), f = useFilters({ tabs: TABS.map(([id]) => id), kinds: KINDS.map(([id]) => id) }), { tab, kind, query } = f, [asking, setAsking] = useState(false), asked = askedAll();
  const every = useMemo(() => [...documentos, ...carteiras], [documentos, carteiras]), all = useMemo(() => every.filter((x) => !x.feito === (tab === "fazer")).sort((a, b) => (tab === "fazer" ? a.desde.localeCompare(b.desde) : (b.decididoEm || "").localeCompare(a.decididoEm || ""))), [every, tab]);
  const list = all.filter((x) => KINDS.find(([id]) => id === kind)[2](x) && has(`${x.nome} ${x.name}`, query)), one = f.open && every.find((x) => x.id === f.open);
  return (
    <>
      <Head title="Documentos" text="Confira o que foi enviado ou trocado depois do cadastro. A pessoa recebe o aviso na hora."><div className={styles.askAll}><Button variant="secondary" onClick={() => setAsking(true)}>Pedir a todos</Button></div></Head>
      {asked.map((p) => <p key={`${p.area}${p.documento}`} className={styles.note}>Você pediu {p.documento} a {p.area === "empresa" ? "todas as empresas" : "todos os autônomos"}, até {dayShort(p.ate).toLowerCase()}.</p>)}
      <Filters tabs={TABS} tab={tab} onTab={(t) => f.go(t)} kinds={all.length ? KINDS.map(([id, name, test]) => [id, name, all.filter(test).length]) : []} kind={kind} onKind={(k) => f.go(tab, k)} />
      {list.length > 0 && <Sum art={tab === "fazer" ? "documento" : "feito"} label={tab === "fazer" ? "Para conferir" : "Conferidos"} value={list.length.toLocaleString("pt-BR")}>{tab === "fazer" && oldest(list)}</Sum>}
      {list.length || query ? <List label="Documentos" search="Buscar pelo nome" items={list} filters={f} row={(x) => { const w = waitOf(x); return <Row key={x.id} name={x.nome} foto={x.foto} badge={x.tipo === "carteira" ? "book" : "doc"} text={x.tipo === "carteira" ? `${x.name}: ${x.funcoes.map(jobName).join(", ")}` : x.name} flags={x.anterior && !x.feito ? [["É uma troca", false]] : []} when={x.feito ? `${x.feito === "aprovado" ? "Aprovado" : x.suspeita ? "Em verificação" : "Pedimos outro"}, ${dayOf(x.decididoEm).toLowerCase()}` : w.text} late={!x.feito && w.late} onOpen={() => f.show(x.id)} />; }} />
        : all.length ? <Blank action={{ name: "Ver todos", onClick: () => f.go(tab) }}>Nenhum documento deste tipo agora.</Blank> : <Blank done={tab === "fazer"}>{tab === "fazer" ? "Nenhum documento para conferir. Quando alguém enviar, aparece aqui." : "Os documentos que você conferir ficam aqui."}</Blank>}
      {one && <PaperSheet key={one.id} item={one} onClose={() => f.show(null)} />}
      {asking && <AskPaper onClose={() => setAsking(false)} />}
    </>
  );
}
