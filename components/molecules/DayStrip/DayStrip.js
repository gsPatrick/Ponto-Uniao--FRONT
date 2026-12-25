"use client";
import BrandMark from "@/components/atoms/BrandMark/BrandMark";
import { dayName, monthName, parse, weekday } from "@/lib/missions";
import styles from "./DayStrip.module.css";

/**
 * Dias em fila. Cada dia é um U: o ponto cai nele quando está em `on`.
 * selected: dia aberto; hint: texto curto por dia para leitor de tela.
 * tag: texto visível no pé do dia; dim: dia apagado, sem nada para ver.
 */
/** Começa pelo que está escrito no dia: quem comanda por voz diz o que vê. "Qua 9, 3 missões, hoje". */
function says(day, text) {
  const near = dayName(day);
  return [`${weekday(day)} ${parse(day).getDate()}`, text, (near.includes(",") ? monthName(day.slice(0, 7)).split(" ")[0] : near).toLowerCase()].filter(Boolean).join(", ");
}
export default function DayStrip({ days, selected, on = [], hint, tag, dim, onPick, label, multi = false }) {
  return (
    <div className={styles.root} role="group" aria-label={label}>
      {days.map((day, i) => {
        const full = on.includes(day);
        const active = multi ? full : day === selected;
        return (
          <button key={day} type="button" aria-pressed={active} aria-label={says(day, (tag ?? hint)?.(day))}
            className={`${styles.day} ${active ? styles.active : ""} ${dim?.(day) ? styles.dim : ""}`} style={{ "--i": i }} onClick={() => onPick(day)}>
            <span className={styles.name}>{weekday(day)}</span>{" "}
            <span className={styles.number}>{parse(day).getDate()}</span>{" "}
            <BrandMark key={String(full)} state={full ? "join" : "empty"} />
            {tag && <span className={styles.tag}>{tag(day)}</span>}
          </button>
        );
      })}
    </div>
  );
}
