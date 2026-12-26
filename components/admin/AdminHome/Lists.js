"use client";
/** As listas do Início: missões de hoje, filas em resumo e empresas que mais renderam. */
import Link from "next/link";
import Avatar from "@/components/atoms/Avatar/Avatar";
import BrandMark from "@/components/atoms/BrandMark/BrandMark";
import Paged from "@/components/molecules/Paged/Paged";
import { openIn } from "@/lib/admin/missions";
import { queuesOf } from "@/lib/admin/queues";
import { spanText, time } from "@/lib/missions";
import { brl } from "@/lib/themes";
import styles from "./Lists.module.css";

const DAY = 6;
const num = (n) => n.toLocaleString("pt-BR");
const STATE = { acontecendo: "Agora", encerrada: "Terminou", proxima: "" };
const Calm = ({ children }) => <div className={styles.calm}><BrandMark state="empty" /><p>{children}</p></div>;

const wait = (m) => Math.max(0, ...m.semCheckin.map((p) => p.minutos));
/** Quem não fez check-in vem primeiro, depois lugar vazio de missão que não terminou: ainda dá tempo de chamar alguém. */
export function Today({ missoes, hoje, className }) {
  const open = (m) => (m.state === "encerrada" ? 0 : m.seats - m.reservadas), list = [...missoes].sort((a, b) => wait(b) - wait(a) || (open(b) > 0) - (open(a) > 0) || (a.state === "encerrada") - (b.state === "encerrada") || a.start - b.start), risk = missoes.filter((m) => openIn(m) > 0).length, gone = hoje.semCheckin.pessoas;
  return (
    <section className={className}>
      <div className={styles.head}><h2>Missões de hoje</h2><p>{missoes.length ? `${num(hoje.missoes)} no dia, ${num(hoje.acontecendo)} agora${gone ? `, ${num(gone)} sem check-in` : ""}${risk ? `, ${num(risk)} com lugar vazio` : ""}` : ""}</p></div>
      {list.length ? <Paged items={list} size={DAY} label="Páginas das missões de hoje" className={styles.fill}>{(part) => <ul className={styles.rows}>{part.map((m) => (
        <li key={m.id}><span className={styles.time}>{time(m)}</span><span className={styles.what}><strong>{m.name}</strong>{m.empresa.nome}, {m.unidade.nome}{m.semCheckin.map((p) => <span key={p.conta} className={styles.gone}><b>{p.nome}</b>, sem check-in {`há ${spanText(p.minutos / 60)}`.replace(/ /g, "\u00a0")}</span>)}</span><span className={`${styles.end} ${m.semCheckin.length || open(m) > 0 ? styles.risk : ""}`}><b>{m.semCheckin.length ? `${m.semCheckin.length} não ${m.semCheckin.length > 1 ? "chegaram" : "chegou"}` : open(m) > 0 ? `Falta${open(m) > 1 ? "m" : ""} ${open(m)}` : STATE[m.state] || "Completa"}</b>{m.reservadas} de {m.seats}</span></li>
      ))}</ul>}</Paged> : <Calm>Nenhuma missão hoje. Quando uma loja publicar, ela aparece aqui.</Calm>}
    </section>
  );
}
const LOW = 5;
/** Unidades que vão parar de publicar se não recarregarem. */
export function Low({ baixos, hidden, className }) {
  const { itens, total, minimo } = baixos, cash = (n) => (hidden ? "R$ •••" : brl(n));
  const top = (r) => (!r ? "Sem recarga em aberto" : r.fase === "conferencia" ? `Recarga de ${cash(r.valor)} para você conferir` : `Recarga de ${cash(r.valor)} pedida, ainda sem pagamento`);
  return (
    <section className={className}>
      <div className={styles.head}><h2>Saldo acabando</h2><p>{total ? `${num(total)} ${total === 1 ? "unidade" : "unidades"} abaixo de ${cash(minimo)}` : ""}</p></div>
      {itens.length ? <Paged items={itens} size={LOW} label="Páginas do saldo acabando" className={styles.fill}>{(part) => <ul className={styles.rows}>{part.map((x) => (
        <li key={x.unidade.id} className={styles.low}><span className={styles.what}><strong>{x.empresa.nome}, {x.unidade.nome}</strong><span className={styles.gone}>{top(x.recarga)}</span></span><span className={styles.end}><b className={x.saldo < 0 ? styles.debt : ""}>{hidden ? "R$ •••" : brl(x.saldo)}</b>{x.reservado > 0 ? `${cash(x.reservado)} reservados` : "Nada reservado"}</span></li>
      ))}</ul>}</Paged> : <Calm>Nenhuma unidade com saldo abaixo de {cash(minimo)}.</Calm>}
    </section>
  );
}
export function Queues({ filas, count, hrefOf = () => "", className }) {
  const rows = queuesOf(filas);
  return (
    <section className={className}>
      <div className={styles.head}><h2>Suas filas</h2><p>{count ? `${num(count)} no total` : ""}</p></div>
      {rows.length ? <dl className={styles.queues}>{rows.map((q) => <div key={q.id} className={hrefOf(q) ? styles.to : ""}><dt>{hrefOf(q) ? <Link href={hrefOf(q)}>{q.name}</Link> : q.name}</dt><dd>{num(q.quantos)}</dd></div>)}</dl> : <Calm>Nenhuma fila com gente esperando.</Calm>}
    </section>
  );
}
export function Shops({ ganho, hidden, className }) {
  const { itens, total } = ganho.empresas, rest = Math.round((ganho.missoes.taxa - itens.reduce((t, e) => t + e.taxa, 0)) * 100) / 100, others = total - itens.length;
  return (
    <section className={className}>
      <div className={styles.head}><h2>De onde vem a taxa</h2></div>
      {itens.length ? <ul className={styles.rows}>
        {itens.map((e) => <li key={e.id} className={styles.shop}><span className={styles.face}><Avatar name={e.nome} /></span><span className={styles.what}><strong>{e.nome}</strong>{num(e.missoes)} {e.missoes === 1 ? "missão" : "missões"} no mês</span><b>{hidden ? "R$ •••" : brl(e.taxa)}</b></li>)}
        {others > 0 && <li className={styles.shop}><span className={styles.face}><Avatar name="+" /></span><span className={styles.what}><strong>{others === 1 ? "Mais 1 empresa" : `Outras ${num(others)} empresas`}</strong>Somadas</span><b>{hidden ? "R$ •••" : brl(rest)}</b></li>}
      </ul> : <Calm>Quando uma loja confirmar as horas da primeira missão, a taxa dela aparece aqui.</Calm>}
    </section>
  );
}
