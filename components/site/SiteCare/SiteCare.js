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
import styles from "./SiteCare.module.css";

const CARES = [
  { id: "seguranca", title: "Sua segurança", text: "Use o equipamento certo para a função e recuse o que parecer arriscado." },
  { id: "deslocamento", title: "Seu deslocamento", text: "Some o tempo e o custo da ida e da volta antes de reservar." },
  { id: "impostos", title: "Seus impostos", text: "Separe uma parte do que receber para o INSS e os impostos." },
];

export default function SiteCare() {
  const [section, seen] = useReveal("0px 0px -30% 0px");
  const [marked, setMarked] = useState([]);
  const all = marked.length === CARES.length;
  const toggle = (id) => setMarked(marked.includes(id) ? marked.filter((m) => m !== id) : [...marked, id]);

  return (
    <section ref={section} id="conta-propria" className={`${styles.section} ${seen ? "" : styles.wait} ${all ? styles.all : ""}`}>
      <div className={styles.wave} aria-hidden="true" />
      <div className={styles.head}>
        <h2 className={styles.title}>Você trabalha por conta própria.</h2>
        <p className={styles.text}>O Ponto União liga você às lojas. A escolha é sua, e estes cuidados também.</p>
      </div>
      <ul className={styles.list}>
        {CARES.map((c, i) => {
          const on = marked.includes(c.id);
          return (
            <li key={c.id} style={{ "--i": i }}>
              <button type="button" className={styles.row} aria-pressed={on} onClick={() => toggle(c.id)}>
                <span className={styles.mark}><BrandMark key={String(on)} state={on ? "join" : "empty"} /></span>
                <span className={styles.name}>{c.title}</span>
                <span className={styles.info}>{c.text}</span>
              </button>
            </li>
          );
        })}
      </ul>
      <div className={styles.foot}>
        <p className={styles.status} aria-live="polite">
          <span key={String(all)}>{all ? "Combinado. Agora é escolher a missão." : "Toque em cada cuidado que você já entendeu."}</span>
        </p>
        <a className={styles.more} href="/conta-propria">Ler com calma</a>
        <Button variant="secondary" href="/entrar?etapa=cadastro">Quero trabalhar</Button>
      </div>
    </section>
  );
}
