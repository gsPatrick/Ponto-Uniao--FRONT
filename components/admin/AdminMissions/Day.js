/** O dia em colunas: quantas pessoas trabalham em cada hora. A hora de agora leva o ponto. */
import { hourOfDay, peoplePerHour } from "@/lib/admin/missions";
import styles from "./Day.module.css";

export default function Day({ list }) {
  const hours = peoplePerHour(list), top = Math.max(...hours.map((h) => h.n)), now = hourOfDay();
  if (!(top > 0)) return null;
  const peak = hours.find((h) => h.n === top);
  return (
    <div className={styles.day}>
      <p>Pessoas trabalhando por hora<span className="sr-only">. O maior movimento é às {peak.h}h, com {top.toLocaleString("pt-BR")}</span></p>
      <ol aria-hidden="true" className={top > 99 ? styles.many : ""} style={{ "--n": hours.length }}>
        {hours.map(({ h, n }, i) => <li key={h} className={`${h === now ? styles.now : h < now ? styles.past : ""} ${h === peak.h ? styles.peak : ""}`} style={{ "--h": n / top, "--i": i }}><b>{n > 0 && n.toLocaleString("pt-BR")}</b><i /><span>{h}h</span></li>)}
      </ol>
    </div>
  );
}
