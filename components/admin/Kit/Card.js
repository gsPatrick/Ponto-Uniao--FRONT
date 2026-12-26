import styles from "./Adjust.module.css";

/** Bloco de um tópico de Sistema: título curto, uma frase e os ajustes. Sem título, só o fundo. */
export default function Card({ title, text, children }) {
  return <section className={styles.card}>{title && <h3 className={styles.name}>{title}</h3>}{text && <p className={styles.say}>{text}</p>}<div>{children}</div></section>;
}
