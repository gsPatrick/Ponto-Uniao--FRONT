import BrandMark from "@/components/atoms/BrandMark/BrandMark";
import { count, hourText, iso, shortDate, today, weekday } from "@/lib/missions";
import { pauseEnd, when } from "@/services/missions";
import styles from "./WorkerPause.module.css";

const HOUR = 36e5, DAY = 24;
/** Até 72 horas, a conta é em horas; mais que isso, em dias. No fim, em minutos. */
function leftText(hours) {
  if (hours * 60 < 60) return count(Math.max(1, Math.ceil(hours * 60)), "minuto", "minutos");
  return hours <= 72 ? count(Math.ceil(hours), "hora", "horas") : count(Math.ceil(hours / DAY), "dia", "dias");
}
const hourOf = (d) => hourText(d.getHours() + d.getMinutes() / 60);

/** Quanto falta e quando volta. Cada 24 horas são um U; o ponto já caiu nas que passaram. */
export default function Hero({ pause, hours }) {
  const end = pauseEnd(pause);
  const steps = Array.from({ length: Math.ceil(hours / DAY) }, (_, i) => new Date(end - (Math.ceil(hours / DAY) - i) * DAY * HOUR));
  const back = new Date(end);
  return (
    <section className={styles.hero}>
      <p className={styles.big}><strong>{leftText((end - Date.now()) / HOUR)}</strong>Você volta a reservar em {when(pause)}.</p>
      <ol className={`${styles.days} ${steps.length >= 7 ? styles.many : ""}`}>
        {steps.map((d) => { const past = d.getTime() + DAY * HOUR <= Date.now(); const day = iso(d); return <li key={day} className={past ? styles.past : ""}><BrandMark state={past ? "join" : "empty"} /><span>{day === today() ? "Hoje" : weekday(day)}</span></li>; })}
        <li className={styles.back}><BrandMark state="join" /><span>{shortDate(iso(back))}, {hourOf(back)}</span></li>
      </ol>
    </section>
  );
}
