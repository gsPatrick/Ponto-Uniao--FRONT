import styles from "./Checkbox.module.css";

/** O ponto cai na caixa quando a pessoa aceita. */
export default function Checkbox({ checked, onChange, error, children }) {
  return (
    <label className={`${styles.row} ${error ? styles.error : ""}`}>
      <input type="checkbox" className="sr-only" checked={checked} aria-invalid={!!error} onChange={(e) => onChange(e.target.checked)} />
      <span className={styles.box} aria-hidden="true"><span className={styles.dot} /></span>
      <span>{children}{error && <span className={styles.note} role="alert">{error}</span>}</span>
    </label>
  );
}
