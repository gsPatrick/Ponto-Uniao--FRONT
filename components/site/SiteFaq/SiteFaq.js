"use client";
/**
 * SiteFaq: dúvidas de quem trabalha e de quem contrata.
 *
 * Driver:    tocar na pergunta. Uma aberta por vez; tocar de novo fecha.
 * Resposta:  o U, de cabeça para baixo, vira e recebe o ponto
 * Preso:     título e escolha acompanham a leitura, em todos os tamanhos
 */
import { useState } from "react";
import Segmented from "@/components/molecules/Segmented/Segmented";
import useReveal from "@/hooks/useReveal";
import { useLive } from "@/lib/regras-agora";
import { SITE } from "@/lib/siteTexts";
import QUESTIONS from "./questions";
import styles from "./SiteFaq.module.css";

const { duvidas, botoes } = SITE;
const GROUPS = [{ id: "trabalhar", name: botoes.autonomo }, { id: "empresa", name: botoes.empresa }];

export default function SiteFaq() {
  const [section, seen] = useReveal();
  useLive();
  const [group, setGroup] = useState("trabalhar");
  const [open, setOpen] = useState(0);

  const change = (id) => {
    setGroup(id);
    setOpen(0);
    // Trocou no meio da lista: volta para a primeira pergunta do outro grupo.
    if (section.current.getBoundingClientRect().top < 0) section.current.scrollIntoView();
  };

  // Fechar a resposta de cima sobe a lista: a pergunta tocada não pode sumir embaixo do título.
  const toggle = (i, item) => {
    setOpen(i === open ? -1 : i);
    setTimeout(() => item.scrollIntoView({ block: "nearest" }), 440);
  };

  return (
    <section ref={section} id="duvidas" className={`${styles.section} ${seen ? "" : styles.wait}`}>
      <div className={styles.head}>
        <h2 className={styles.title}>{duvidas.titulo}</h2>
        <div className={styles.picker}>
          <Segmented label="Dúvidas de quem" options={GROUPS} value={group} onChange={change} />
        </div>
      </div>
      <ul key={group} className={styles.list}>
        {QUESTIONS[group].map(({ q, a }, i) => {
          const on = i === open;
          const id = `duvida-${group}-${i}`;
          return (
            <li key={q} className={`${styles.item} ${on ? styles.open : ""}`} style={{ "--i": i }}>
              <h3>
                <button type="button" className={styles.question} aria-expanded={on} aria-controls={id} onClick={(e) => toggle(i, e.currentTarget.closest("li"))}>
                  <span>{q}</span>
                  <svg viewBox="4 4 56 56" className={styles.mark} aria-hidden="true">
                    <path className={styles.cup} d="M14 24v10a18 18 0 0 0 36 0V24" />
                    <circle className={styles.dot} cx="32" cy="18" r="9" />
                  </svg>
                </button>
              </h3>
              <div id={id} className={styles.fold}><div><p>{a}</p></div></div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
