"use client";
import Icon from "@/components/atoms/Icon/Icon";
import usePrefs from "@/hooks/usePrefs";
import { addDays, dayName, monthKey, monthName, parse } from "@/lib/missions";
import styles from "./MonthCalendar.module.css";

const WEEK = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];

/** O número que aparece também é lido: "Hoje, 9 de dezembro". */
function says(day) {
  const near = dayName(day);
  return near.includes(",") ? near : `${near}, ${parse(day).toLocaleDateString("pt-BR", { day: "numeric", month: "long" })}`;
}
/**
 * Mês inteiro. O ponto marca dias com missão; dia bloqueado fica riscado; dia escolhido (picked) fica cheio.
 * month: "2026-12"; first e last: meses do começo e do fim; min: primeiro dia que dá para tocar; today: o dia com o contorno, quando não é o min; trim esconde as semanas que já passaram;
 * fill estica os dias até a altura do cartão.
 */
export default function MonthCalendar({ month, first, last, min, today = min, blocked = [], picked = [], marked, trim = false, fill = false, onMonth, onPick }) {
  const [{ semana }] = usePrefs(), from = semana === "segunda" ? 1 : 0, column = (d) => (parse(d).getDay() - from + 7) % 7; // em que coluna o dia cai
  const start = `${month}-01`;
  const days = Array.from({ length: 31 }, (_, i) => addDays(start, i)).filter((d) => d.startsWith(month) && (!trim || d >= addDays(min, -column(min))));
  const move = (n) => onMonth(monthKey(start, -n));
  return (
    <div className={`${styles.root} ${fill ? styles.fill : ""}`}>
      <div className={styles.head}>
        <h2 aria-live="polite">{monthName(month)}</h2>
        <button type="button" aria-label="Mês anterior" disabled={month <= first} onClick={() => move(-1)}><Icon name="back" /></button>
        <button type="button" aria-label="Próximo mês" disabled={month >= last} onClick={() => move(1)}><Icon name="next" /></button>
      </div>
      <div className={styles.week} aria-hidden="true">{[...WEEK.slice(from), ...WEEK.slice(0, from)].map((w) => <span key={w}>{w}</span>)}</div>
      <div key={month} className={styles.days} role="group" aria-label={monthName(month)}>
        {days.map((d, i) => {
          const [off, on, yes] = [blocked.includes(d), marked.includes(d), picked.includes(d)];
          return (
            <button key={d} type="button" disabled={d < min} aria-pressed={off || yes} aria-label={`${says(d)}${on ? ", com missão" : off ? ", indisponível" : ""}`}
              className={`${off ? styles.off : ""} ${yes ? styles.yes : ""} ${on ? styles.on : ""} ${d === today ? styles.today : ""}`} style={i ? undefined : { gridColumnStart: column(d) + 1 }} onClick={() => onPick(d)}>
              {parse(d).getDate()}
            </button>
          );
        })}
      </div>
    </div>
  );
}
