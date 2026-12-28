import Link from "next/link";
import Icon from "@/components/atoms/Icon/Icon";
import styles from "./Page.module.css";

const LONG = 24; // nome comprido fica menor, para não tomar a tela
/** Peças que toda tela das áreas usa: título, bloco e lista de linhas. back: { href, name } mostra a seta de voltar antes do título. */
export function PageHead({ title, text, back, children }) {
  return (
    <header data-guia="topo" className={`${styles.head} ${back ? styles.backed : ""}`}>
      {back && <Link href={back.href} className={styles.back} aria-label={back.name}><Icon name="back" size={24} /></Link>}
      <div><h1 className={`${styles.title} ${title.length > LONG ? styles.long : ""}`}>{title}</h1>{text && <p className={styles.text}>{text}</p>}</div>
      {children}
    </header>
  );
}
export function Block({ title, action, children, className = "" }) {
  return (
    <section className={`${styles.block} ${className}`}>
      <div className={styles.bar}><h2 className={styles.sub}>{title}</h2>{action}</div>
      {children}
    </section>
  );
}
export const Rows = ({ children }) => <ul className={styles.rows}>{children}</ul>;
export const Row = ({ title, text, children }) => (
  <li className={styles.row}><div><p className={styles.name}>{title}</p>{text && <p className={styles.note}>{text}</p>}</div>{children && <div className={styles.end}>{children}</div>}</li>
);
export const Empty = ({ children, action }) => <div className={styles.empty}><p>{children}</p>{action}</div>;
