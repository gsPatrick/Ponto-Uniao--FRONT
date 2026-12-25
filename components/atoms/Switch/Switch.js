import styles from "./Switch.module.css";

export default function Switch({ checked, onChange, label }) {
  return (
    <button type="button" role="switch" aria-checked={checked} className={styles.row} onClick={() => onChange(!checked)}>
      <span>{label}</span>
      <span className={`${styles.track} ${checked ? styles.on : ""}`}><span className={styles.dot} /></span>
    </button>
  );
}
