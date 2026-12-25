"use client";
/**
 * Table: a lista de tudo no painel. No computador, colunas alinhadas; no celular, cada linha vira um bloco com o mesmo conteúdo.
 * head: nome de cada coluna, da primeira à última. row(item): { lead, title, text, cells: [], value, state: [tom, texto] }.
 * picked: Set de ids marcados; onPick(id) liga as caixas de marcar, e canPick diz em quais linhas.
 */
import Icon from "@/components/atoms/Icon/Icon";
import Paged from "@/components/molecules/Paged/Paged";
import { State } from "@/components/equipe/Kit/Kit";
import styles from "./Table.module.css";

export default function Table({ label, items, head, row, onOpen, picked, onPick, canPick = () => true, size = 12, reset, empty }) {
  if (!items.length) return empty;
  const Line = onOpen ? "button" : "div";
  return (
    <Paged items={items} size={size} label={`Páginas de ${label.toLowerCase()}`} reset={reset}>{(part) => (
      <div className={styles.box}>
        <div className={`${styles.grid} ${onPick ? styles.picks : ""}`} style={{ "--cells": head.length - 2 }}>
          <div className={styles.head} aria-hidden="true">{onPick && <span />}{head.map((h, i) => <span key={h || i} className={i === head.length - 1 ? styles.right : ""}>{h}</span>)}</div>
          <ul aria-label={label}>
            {part.map((it) => {
              const r = row(it), able = onPick && canPick(it);
              return (
                <li key={it.id}>
                  {onPick && (able ? <label className={styles.pick}><input type="checkbox" className="sr-only" checked={picked.has(it.id)} onChange={() => onPick(it.id)} /><span className="sr-only">Marcar {r.title}</span><span className={styles.tick} aria-hidden="true"><Icon name="check" size={16} /></span></label> : <span className={styles.pick} />)}
                  <Line {...(onOpen && { type: "button", onClick: () => onOpen(it) })} className={styles.line}>
                    <span className={styles.main}>{r.lead}<span><strong>{r.title}</strong>{r.text && <small>{r.text}</small>}</span></span>
                    {r.cells.map((c, i) => <span key={i} className={styles.cell}><span className="sr-only">{head[i + 1]}: </span>{c || "Não informado"}</span>)}
                    <span className={styles.end}>{r.value && <b>{r.value}</b>}{r.state && <State tone={r.state[0]}>{r.state[1]}</State>}</span>
                  </Line>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    )}</Paged>
  );
}
