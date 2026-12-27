"use client";
/** AdminSupport: a caixa de entrada. Suporte, acidentes, dados pessoais, revisão da conta, em uma lista só; quem quer encerrar a empresa leva à página de Empresas. */
import { useMemo } from "react";
import Link from "next/link";
import { Blank, Filters, Head, List, Row, Sum } from "@/components/admin/Kit";
import Button from "@/components/atoms/Button/Button";
import Icon from "@/components/atoms/Icon/Icon";
import useAdmin from "@/hooks/useAdmin";
import useFilas from "@/hooks/useFilas";
import useFilters from "@/hooks/useFilters";
import { hrefOf } from "@/lib/admin/menu";
import { ago, until, oldest, waitOf } from "@/lib/admin/queues";
import { TABS, TYPES, fromText, inbox, lastText, tabOf, typeOf } from "@/lib/admin/requests";
import { plural } from "@/lib/company";
import { requestsNow } from "@/services/admin/atendimento";
import TalkSheet from "./TalkSheet";
import styles from "./AdminSupport.module.css";

const NONE = { esperando: "Ninguém esperando resposta. Quando alguém escrever, aparece aqui.", respondidos: "Os pedidos que você responder ficam aqui até alguém encerrar.", encerrados: "Nenhum pedido encerrado ainda." };
const endOf = (day) => `${day}T23:59:59`;
export function dueOf(p) {
  if (tabOf(p) !== "esperando") return { text: `${p.situacao === "encerrado" ? "Encerrado" : "Respondido"} ${ago(p.mudouEm || p.desde)}`, late: false };
  if (p.prazo) return { text: until(endOf(p.prazo)).split(",")[0].replace(/^./, (c) => c.toUpperCase()), late: new Date(endOf(p.prazo)) < new Date() };
  return waitOf(p);
}
export default function AdminSupport() {
  const all = useAdmin(requestsNow), f = useFilters({ tabs: TABS.map(([id]) => id), kinds: ["todos", ...TYPES.map((t) => t.id)] }), { tab, kind, query } = f;
  const here = useMemo(() => all.filter((p) => tabOf(p) === tab), [all, tab]), list = useMemo(() => inbox(all, { tab, kind, query }), [all, tab, kind, query]);
  const leaving = useFilas().encerramentos?.quantos || 0, exit = hrefOf({ id: "encerramentos" });
  const hurt = all.filter((p) => p.tipoDaCaixa === "acidente" && tabOf(p) === "esperando"), one = f.open && all.find((p) => p.id === f.open);
  return (
    <>
      <Head title="Suporte" text="Abra um pedido, leia e responda. A pessoa recebe o aviso na hora." />
      {hurt.length > 0 && kind !== "acidente" && tab === "esperando" && <section className={styles.first} aria-label="Primeiro os acidentes"><Icon name="heart" size={28} /><p><strong>{plural(hurt.length, "relato de acidente", "relatos de acidente")}</strong>Responda antes dos outros pedidos.</p><Button variant="secondary" onClick={() => f.go("esperando", "acidente")}>Ver acidentes</Button></section>}
      {leaving > 0 && exit && tab === "esperando" && <Link href={exit} className={`${styles.first} ${styles.quiet}`}><Icon name="exit" size={28} /><p><strong>{plural(leaving, "empresa quer encerrar", "empresas querem encerrar")}</strong>Veja o que falta e o saldo para devolver.</p><Icon name="next" size={22} /></Link>}
      <Filters tabs={TABS} tab={tab} onTab={(t) => f.go(t)} kinds={here.length ? [["todos", "Todos", here.length], ...TYPES.map((t) => [t.id, t.name, here.filter((p) => p.tipoDaCaixa === t.id).length])] : []} kind={kind} onKind={(k) => f.go(tab, k)} />
      {list.length > 0 && <Sum art={{ esperando: "conversa", respondidos: "espera", encerrados: "feito" }[tab]} label={{ esperando: "Esperando resposta", respondidos: "Respondidos", encerrados: "Encerrados" }[tab]} value={list.length.toLocaleString("pt-BR")}>{tab === "esperando" && oldest(list)}</Sum>}
      {list.length || query ? (
        <List label="Pedidos" search="Buscar por nome ou assunto" items={list} filters={f} row={(p) => { const due = dueOf(p), type = typeOf(p.tipoDaCaixa); return (
          <Row key={p.id} name={p.nome} foto={p.foto} badge={type.icon} text={p.assunto} flags={[[p.tipoDaCaixa === "suporte" ? fromText(p) : type.one, p.tipoDaCaixa === "acidente"]]} mid={<span className={styles.last}>{lastText(p)}</span>} when={due.text} late={due.late} onOpen={() => f.show(p.id)} />
        ); }} />
      ) : here.length ? <Blank action={{ name: "Ver todos", onClick: () => f.go(tab) }}>Nenhum pedido deste tipo agora.</Blank> : <Blank done={tab === "esperando"}>{NONE[tab]}</Blank>}
      {one && <TalkSheet key={one.id} request={one} onClose={() => f.show(null)} />}
    </>
  );
}
