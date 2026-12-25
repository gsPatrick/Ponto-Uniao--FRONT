import styles from "./ThemeToggle.module.css";

/** Sol que vira lua: um segundo ponto cobre o primeiro. */
export default function ThemeToggle({ theme, onTheme }) {
  const dark = theme === "tarde";
  return (
    <button type="button" role="switch" aria-checked={dark} aria-label="Modo escuro"
      className={`${styles.button} ${dark ? styles.dark : ""}`} onClick={(e) => onTheme(dark ? "encontro" : "tarde", e)}>
      <svg viewBox="0 0 32 32" width="28" height="28" aria-hidden="true">
        <mask id="eclipse"><rect width="32" height="32" fill="#fff" /><circle className={styles.shade} cx="16" cy="16" r="8" fill="#000" /></mask>
        <circle className={styles.sun} cx="16" cy="16" r="7" fill="currentColor" mask="url(#eclipse)" />
        <g className={styles.rays} stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
          {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => <path key={a} d="M16 3v2.5" transform={`rotate(${a} 16 16)`} />)}
        </g>
      </svg>
    </button>
  );
}
