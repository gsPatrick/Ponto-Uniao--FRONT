import styles from "./Stars.module.css";

const STAR = "M12 3l2.7 5.9 6.3.7-4.7 4.3 1.3 6.3L12 17l-5.6 3.2 1.3-6.3L3 9.6l6.3-.7z";

/** Nota já dada, só para ler. Para avaliar, use Rating. */
export default function Stars({ n }) {
  return <span className={styles.stars} role="img" aria-label={`${n} de 5 estrelas`}>{[1, 2, 3, 4, 5].map((i) => <svg key={i} viewBox="0 0 24 24" className={i <= n ? styles.lit : ""} aria-hidden="true"><path d={STAR} /></svg>)}</span>;
}
