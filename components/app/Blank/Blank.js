/** Tela sem dados: o ponto procura o lugar dele enquanto a pessoa lê o que vem depois. */
import styles from "./Blank.module.css";

export default function Blank({ title, text, soft = false, children }) {
  return (
    <section className={`${styles.root} ${soft ? styles.soft : ""}`}>
      <svg viewBox="0 0 64 64" aria-hidden="true"><path d="M14 24v10a18 18 0 0 0 36 0V24" /><circle cx="32" cy="18" r="9" /></svg>
      <div><h2>{title}</h2><p>{text}</p>{children && <div className={styles.act}>{children}</div>}</div>
    </section>
  );
}
