"use client";
import Icon from "@/components/atoms/Icon/Icon";
import { shortDate } from "@/lib/missions";
import { brl } from "@/lib/themes";
import styles from "./PayChart.module.css";

const name = (w) => w.label || shortDate(w.date);
/** Valores por período. Mais que `span` viram janelas, da mais nova para trás. O ponto pousa na coluna escolhida. weeks: [{ date, total, label?, empty? }]. say: como ler o total em voz alta. */
export default function PayChart({ weeks: all, at: index, onAt: pick, span: SPAN = 8, hidden = false, say = brl, none = "sem valor", label = "Repasses por semana", className = "" }) {
  const end = all.length - SPAN * Math.floor((all.length - 1 - index) / SPAN);
  const start = Math.max(0, end - SPAN);
  const weeks = all.slice(start, end);
  const at = index - start;
  const onAt = (i) => pick(start + i);
  const paged = all.length > SPAN;
  const top = Math.max(1, ...weeks.map((w) => w.total));
  const height = (w) => (w.empty ? 26 : Math.max(12, (w.total / top) * 100));
  return (
    <div className={`${styles.chart} ${weeks.length > 5 ? styles.many : ""} ${paged ? styles.paged : ""} ${className}`} role="group" aria-label={label} style={{ "--at": at, "--n": weeks.length }}>
      {paged && (
        <div className={styles.turn}>
          <button type="button" aria-label="Períodos anteriores" disabled={start === 0} onClick={() => pick(start - 1)}><Icon name="back" /></button>
          <span aria-live="polite">{name(weeks[0])} a {name(weeks.at(-1))}</span>
          <button type="button" aria-label="Períodos seguintes" disabled={end === all.length} onClick={() => pick(Math.min(all.length, end + SPAN) - 1)}><Icon name="arrow" /></button>
        </div>
      )}
      <span className={styles.lane} aria-hidden="true"><span className={styles.dot} style={{ bottom: `calc((100% - 34px) * ${height(weeks[at]) / 100} + 38px)` }} /></span>
      {weeks.map((w, i) => (
        <button key={w.date} type="button" className={`${styles.col} ${i === at ? styles.on : ""} ${w.empty ? styles.empty : ""}`} aria-pressed={i === at}
          aria-label={hidden ? name(w) : `${name(w)}, ${w.empty ? none : say(w.total)}`} onClick={() => onAt(i)} style={{ "--i": i }}>
          <span className={styles.track}><span className={styles.bar} style={{ height: `${height(w)}%` }} /></span>
          <span>{name(w)}</span>
        </button>
      ))}
    </div>
  );
}
