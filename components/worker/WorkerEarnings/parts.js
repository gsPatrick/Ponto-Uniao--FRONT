"use client";
/** Peças comuns às quatro abas de Ganhos. */
import { createContext, useContext } from "react";
import BrandMark from "@/components/atoms/BrandMark/BrandMark";
import Counter from "@/components/atoms/Counter/Counter";
import Icon from "@/components/atoms/Icon/Icon";
import { countTight, dayShort, hourText } from "@/lib/missions";
import { isSending } from "@/lib/worker";
import styles from "./parts.module.css";

export const Hidden = createContext(false);
/** Valor em reais, ou pontos quando a pessoa escondeu os valores. */
export const Money = ({ value }) => (useContext(Hidden) ? <span aria-label="Valor oculto">R$ •••</span> : <Counter value={value} duration={600} />);
export const PERIODS = [{ id: "mes", name: "Este mês" }, { id: "antes", name: "Mês passado" }, { id: "tudo", name: "Tudo" }];
/** Chave parcial, para mostrar em público. */
export const mask = (key) => (!key ? "" : key.includes("@") ? key.replace(/^(.{2}).*(@.*)$/, "$1•••$2") : `•••${key.slice(-4)}`);

/** "AAAA-MM-DDTHH:MM" → "seg., 28/12, às 22h" */
export const untilText = (until) => { const [day, at] = until.split("T"), [h, min] = at.split(":").map(Number); return `${dayShort(day).toLowerCase()}, às ${hourText(h + min / 60)}`; };

export const Card = ({ title, action, className = "", children }) => (
  <section className={`${styles.card} ${className}`}><div className={styles.top}><h2>{title}</h2>{action}</div>{children}</section>
);

/** Barras deitadas, da maior para a menor. rows: [{ id, name, text, value, art }] */
export function Bars({ rows, max = 1 }) {
  const top = Math.max(max, ...rows.map((r) => r.value));
  return (
    <ul className={styles.bars}>
      {rows.map((r, n) => (
        <li key={r.id} style={{ "--v": r.value / top, "--n": n }}>
          {r.art}<span><strong>{r.name}</strong>{r.text}</span><b><Money value={r.value} /></b><i aria-hidden="true" />
        </li>
      ))}
    </ul>
  );
}

/** O nome do Pix e a situação dele. */
export const pixName = (p) => (p.credito ? "Crédito de contestação" : p.early ? "Pix antecipado" : "Repasse");
export const PixRow = ({ pix, flag, onOpen }) => (
  <li><button type="button" onClick={onOpen}>
    <span className={styles.art}><BrandMark state={isSending(pix) ? "loading" : "rest"} /></span>
    <span className={styles.name}><strong>{pixName(pix)}</strong><span>{dayShort(pix.date)}, {countTight(pix.items.length)}{isSending(pix) && ". Aguardando envio"}{flag && `. ${flag}`}</span></span>
    <b><Money value={pix.total} /></b><Icon name="next" size={18} />
  </button></li>
);
export const List = ({ children, className = "" }) => <ul className={`${styles.list} ${className}`}>{children}</ul>;
export { styles as part };
