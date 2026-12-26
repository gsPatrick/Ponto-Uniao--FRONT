"use client";
/**
 * SiteCare: o aviso de trabalho por conta própria, dito com clareza.
 *
 * Camadas:   cor da parte anterior (0) · onda laranja (1) · texto (2)
 * Driver:    ao chegar, a onda sobe do rodapé. O toque marca cada cuidado.
 * Regra:     o texto nunca depende do toque; marcar é só um gesto de leitura
 *            e não vale como aceite. O aceite de verdade fica no cadastro.
 */
import { useState } from "react";
import BrandMark from "@/components/atoms/BrandMark/BrandMark";
import Button from "@/components/atoms/Button/Button";
import useReveal from "@/hooks/useReveal";
import { SITE } from "@/lib/siteTexts";
import styles from "./SiteCare.module.css";

const { conta: t, botoes } = SITE, CARES = t.cuidados;

export default function SiteCare() {
  const [section, seen] = useReveal("0px 0px -30% 0px");
  const [marked, setMarked] = useState([]);
  const all = CARES.every((_, i) => marked.includes(i));
  const toggle = (id) => setMarked(marked.includes(id) ? marked.filter((m) => m !== id) : [...marked, id]);

  return (
    <section ref={section} id="conta-propria" className={`${styles.section} ${seen ? "" : styles.wait} ${all ? styles.all : ""}`}>
      <div className={styles.wave} aria-hidden="true" />
      <div className={styles.head}>
        <h2 className={styles.title}>{t.titulo}</h2>
        <p className={styles.text}>{t.texto}</p>
      </div>
      <ul className={styles.list}>
        {CARES.map((c, i) => {
          const on = marked.includes(i);
          return (
            <li key={i} style={{ "--i": i }}>
              <button type="button" className={styles.row} aria-pressed={on} onClick={() => toggle(i)}>
                <span className={styles.mark}><BrandMark key={String(on)} state={on ? "join" : "empty"} /></span>
                <span className={styles.name}>{c.nome}</span>
                <span className={styles.info}>{c.texto}</span>
              </button>
            </li>
          );
        })}
      </ul>
      <div className={styles.foot}>
        <p className={styles.status} aria-live="polite">
          <span key={String(all)}>{all ? t.depois : t.antes}</span>
        </p>
        <a className={styles.more} href="/conta-propria">{t.ler}</a>
        <Button variant="secondary" href="/entrar?etapa=cadastro">{botoes.autonomo}</Button>
      </div>
    </section>
  );
}
