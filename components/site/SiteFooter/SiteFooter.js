"use client";
import { LEGAL_LINKS } from "@/lib/legal/meta";
import useReveal from "@/hooks/useReveal";
import styles from "./SiteFooter.module.css";

const LINKS = [
  ["/#trabalhar", "Para trabalhar"], ["/#empresas", "Para empresas"], ["/#escala", "Escala 5x2"], ["/#como-funciona", "Como funciona"],
  ["/#funcoes", "Funções"], ["/#conta-propria", "Conta própria"], ["/#aplicativo", "Aplicativo"], ["/#duvidas", "Dúvidas"], ["/entrar", "Entrar"],
];

/** Letras com a distância até o "u": o impacto do ponto corre dele para as pontas. */
const letters = (text, distance) => [...text].map((c, i) => (
  <span key={i} className={styles.letter} style={{ "--d": distance(i) }}>{c}</span>
));

/**
 * O nome em tamanho de tela; o "u" é a marca. Na primeira vez que o nome fica
 * inteiro à vista, o ponto cai, quica e as letras pulam com o impacto.
 */
export default function SiteFooter() {
  const [word, seen] = useReveal("0px", 0.9);
  return (
    <footer className={styles.footer}>
      <nav className={styles.links} aria-label="Rodapé">
        {LINKS.map(([href, name]) => <a key={href} href={href}>{name}</a>)}
      </nav>
      <p ref={word} className={`${styles.word} ${seen ? styles.drop : styles.wait}`} aria-hidden="true">
        {letters("ponto", (i) => 5 - i)}{" "}
        <svg viewBox="0 0 64 64" className={styles.u}>
          <path className={styles.cup} d="M14 24v10a18 18 0 0 0 36 0V24" />
          <circle className={styles.dot} cx="32" cy="18" r="9" />
        </svg>
        {letters("nião", (i) => i + 1)}
      </p>
      <nav className={`${styles.links} ${styles.legal}`} aria-label="Textos legais">
        {LEGAL_LINKS.map((l) => <a key={l.href} href={l.href}>{l.name}</a>)}
      </nav>
      <div className={styles.base}>
        <p>© 2026 Ponto União</p>
        <p>Quem trabalha pelo Ponto União atua por conta própria.</p>
        <p>
          Desenvolvido por{" "}
          <a className={styles.credit} href="https://codebypatrick.dev" target="_blank" rel="noopener">
            Patrick.Developer<span className="sr-only"> (abre em outra aba)</span>
          </a>
        </p>
      </div>
    </footer>
  );
}
