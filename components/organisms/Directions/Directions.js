import BrandMark from "@/components/atoms/BrandMark/BrandMark";
import { THEMES } from "@/lib/themes";
import styles from "./Directions.module.css";

/** Os dois modos lado a lado. Tocar em um aplica na página inteira. */
export default function Directions({ theme, onTheme }) {
  return (
    <section className={styles.section}>
      <h2 className={styles.heading}>Um sistema, dois modos</h2>
      <div className={styles.row}>
        {THEMES.map((t) => {
          const active = t.id === theme;
          return (
            <article key={t.id} data-theme={t.id} className={`${styles.poster} ${active ? styles.active : ""}`}>
              <span className={styles.mark}><BrandMark key={active} state={active ? "join" : "rest"} /></span>
              <h3 className={styles.name}>{t.name}</h3>
              <p className={styles.line}>{t.line}</p>
              <dl className={styles.facts}>
                <div><dt>Por quê</dt><dd>{t.why}</dd></div>
                <div><dt>Movimento</dt><dd>{t.motion}</dd></div>
              </dl>
              <button type="button" className={styles.use} aria-pressed={active} onClick={(e) => onTheme(t.id, e)}>
                {active ? "Em uso na página" : "Ver na página toda"}
              </button>
            </article>
          );
        })}
      </div>
    </section>
  );
}
