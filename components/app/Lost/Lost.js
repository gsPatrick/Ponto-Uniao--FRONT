import styles from "./Lost.module.css";

/** Página que não existe ou que falhou: o ponto erra o U e rola para fora. */
export default function Lost({ title, text, inside = false, children }) {
  const Tag = inside ? "section" : "main";
  return (
    <Tag className={`${styles.root} ${inside ? styles.inside : ""}`}>
      <svg viewBox="0 0 96 64" className={styles.mark} aria-hidden="true">
        <path d="M14 24v10a18 18 0 0 0 36 0V24" />
        <circle cx="80" cy="49" r="9" />
      </svg>
      <div>
        <h1>{title}</h1>
        <p>{text}</p>
        <div className={styles.acts}>{children}</div>
      </div>
    </Tag>
  );
}
