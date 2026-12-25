"use client";
import BrandMark from "@/components/atoms/BrandMark/BrandMark";
import { dayName, parse, weekday } from "@/lib/missions";
import styles from "./DayStrip.module.css";

/**
 * Dias em fila. Cada dia é um U: o ponto cai nele quando está em `on`.
 * selected: dia aberto; hint: texto curto por dia para leitor de tela.
 * tag: texto visível no pé do dia; dim: dia apagado, sem nada para ver.
 */
export default function DayStrip({ days, selected, on = [], hint, tag, dim, onPick, label, multi = false }) {
  return (
    <div className={styles.root} role="group" aria-label={label}>
      {days.map((day, i) => {
        const full = on.includes(day);
        const active = multi ? full : day === selected;
        return (
          <button key={day} type="button" aria-pressed={active} aria-label={`${dayName(day)}${hint?.(day) ? `, ${hint(day)}` : ""}`}
            className={`${styles.day} ${active ? styles.active : ""} ${dim?.(day) ? styles.dim : ""}`} style={{ "--i": i }} onClick={() => onPick(day)}>
            <span className={styles.name}>{weekday(day)}</span>
            <span className={styles.number}>{parse(day).getDate()}</span>
            <BrandMark key={String(full)} state={full ? "join" : "empty"} />
            {tag && <span className={styles.tag}>{tag(day)}</span>}
          </button>
        );
      })}
    </div>
  );
}
