import styles from "./BrandMark.module.css";

/**
 * A marca. O ponto é a pessoa, o U é o lugar dela; juntos, alguém de braços
 * erguidos. É a única forma do sistema: carregando, sucesso e vaga usam ela.
 *
 * state: rest | loading | join (o ponto cai no U ao montar) | empty (só o U)
 */
export default function BrandMark({ state = "rest", title, className = "" }) {
  return (
    <svg
      viewBox="0 0 64 64"
      className={`${styles.root} ${styles[state]} ${className}`}
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      focusable="false"
    >
      <path className={styles.cup} d="M14 24v10a18 18 0 0 0 36 0V24" />
      <circle className={styles.dot} cx="32" cy="18" r="9" />
    </svg>
  );
}
