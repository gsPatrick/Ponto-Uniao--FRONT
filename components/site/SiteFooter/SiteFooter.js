"use client";
import { useEffect, useState } from "react";
import { LEGAL_LINKS } from "@/lib/legal/meta";
import useReveal from "@/hooks/useReveal";
import { linksOf } from "@/components/site/links";
import { contactsOf } from "@/lib/contact";
import { SITE } from "@/lib/siteTexts";
import { useConfig } from "@/services/config";
import styles from "./SiteFooter.module.css";

const SECTIONS = ["trabalhar", "empresas", "escala", "como", "funcoes", "conta", "aplicativo", "duvidas"];
const yearNow = () => new Date().toLocaleDateString("pt-BR", { year: "numeric", timeZone: "America/Sao_Paulo" });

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
  const { contatos, empresa } = useConfig();
  const contacts = contactsOf(contatos);
  const [here, setHere] = useState(false); // a página pode ter sido montada no ano passado: no navegador, vale o relógio de quem lê
  useEffect(() => setHere(true), []);
  return (
    <footer className={styles.footer}>
      <nav className={styles.links} aria-label="Rodapé">
        {[...linksOf(SECTIONS), ["/entrar", SITE.menu.entrar]].map(([href, name]) => <a key={href} href={href}>{name}</a>)}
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
      {contacts.length > 0 && (
        <nav className={`${styles.links} ${styles.legal}`} aria-label="Contato">
          {contacts.map((c) => <a key={c.id} href={c.href} {...(c.out && { target: "_blank", rel: "noopener" })}>{c.id === "telefone" || c.id === "email" ? c.text : c.name}{c.out && <span className="sr-only"> (abre em outra aba)</span>}</a>)}
        </nav>
      )}
      {(contatos.horario || contatos.endereco) && <p className={styles.where}>{[contatos.horario, contatos.endereco].filter(Boolean).map((t) => <span key={t}>{t}</span>)}</p>}
      <div className={styles.base}>
        <p key={String(here)} suppressHydrationWarning>© {yearNow()} Ponto União</p>
        {empresa.rodape && <p>{empresa.rodape}</p>}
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
