"use client";
/** O que fazer, para quem e até quando. As linhas só viram link quando a tela delas existe. */
import { useState } from "react";
import Link from "next/link";
import Avatar from "@/components/atoms/Avatar/Avatar";
import BrandMark from "@/components/atoms/BrandMark/BrandMark";
import Button from "@/components/atoms/Button/Button";
import Icon from "@/components/atoms/Icon/Icon";
import { WHEN, namesText } from "@/lib/admin/agenda";
import { brl } from "@/lib/themes";
import styles from "./Agenda.module.css";

const FIRST = 7;
function Line({ row, hidden, href }) {
  const inside = (
    <>
      <span className={styles.face}><Avatar name={row.names[0]} /><span className={styles.kind}><Icon name={row.icon} size={13} /></span></span>
      <span className={styles.what}><strong>{row.faz}</strong><span className={styles.who}>{namesText(row)}</span>{row.alerta > 0 && <span className={styles.alert}>{row.alerta === 1 ? "1 com chave trocada há pouco" : `${row.alerta} com chave trocada há pouco`}</span>}</span>
      <span className={styles.end}>{row.total !== null && <b>{hidden ? "R$ •••" : brl(row.total)}</b>}<span className={styles.due}>{row.prazo}</span></span>
      <span className={styles.go}>{href && <Icon name="next" size={20} />}</span>
    </>
  );
  return href ? <Link href={href} className={styles.line}>{inside}</Link> : <div className={styles.line}>{inside}</div>;
}
export default function Agenda({ rows, count, broken, hidden, hrefOf = () => "", className }) {
  const [all, setAll] = useState(false);
  const seen = all ? rows : rows.slice(0, FIRST);
  return (
    <section data-guia="fazer" className={className}>
      <div className={styles.head}><h2>{rows.length ? "O que fazer" : "Tudo em dia"}</h2>{count > 0 && <p>{count.toLocaleString("pt-BR")} esperando você</p>}</div>
      {broken.map((t) => <p key={t.nome} className={styles.broken}><Icon name="info" size={20} /><span><strong>Tarefa automática parada: {t.nome}.</strong> Avise quem cuida do sistema.</span></p>)}
      {rows.length ? WHEN.map(([id, name]) => {
        const part = seen.filter((r) => r.when === id);
        return part.length > 0 && <div key={id} className={`${styles.group} ${id === "atrasado" ? styles.late : ""}`}><h3>{name}</h3><ul>{part.map((r) => <li key={r.id}><Line row={r} hidden={hidden} href={hrefOf(r)} /></li>)}</ul></div>;
      }) : <div className={styles.calm}><BrandMark state="join" /><p>Nenhum Pix, cadastro ou pedido esperando por você.</p></div>}
      {rows.length > FIRST && <Button variant="secondary" full className={styles.more} aria-expanded={all} onClick={() => setAll(!all)}>{all ? "Mostrar menos" : `Mostrar mais ${rows.length - FIRST}`}</Button>}
    </section>
  );
}
