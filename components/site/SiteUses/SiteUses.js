"use client";
/**
 * SiteUses: quando a empresa publica e o que ela encontra.
 *
 * Imagem:    um mês em pontos. Cada situação acende os dias em que há missão.
 * Driver:    tocar, focar ou passar o mouse em uma situação
 * Mobile:    título, mês e situações, para o mês ficar à vista do toque
 */
import { useState } from "react";
import useReveal from "@/hooks/useReveal";
import styles from "./SiteUses.module.css";

const WEEKS = 4;
const all = (...days) => Array.from({ length: WEEKS }, (_, w) => days.map((d) => w * 7 + d)).flat();
const USES = [
  { id: "pico", name: "Pico de movimento", text: "Fim de semana, começo do mês e datas especiais.", days: all(4, 5, 6) },
  { id: "projeto", name: "Projeto com data", text: "Inventário, inauguração ou mudança de layout.", days: [15, 16, 17] },
  { id: "imprevisto", name: "Imprevisto", text: "Chegou mais mercadoria e a loja precisa de apoio hoje.", days: [9] },
  { id: "repete", name: "Demanda que se repete", text: "Publique quantas precisar. Cada missão é aceita à parte, por quem estiver livre.", days: all(1, 3) },
];
const GAINS = [
  ["Cadastro conferido", "Documento e selfie passam por análise antes da primeira reserva."],
  ["Requisitos por missão", "Peça treinamento ou nota mínima quando a função exigir."],
  ["Presença registrada", "Check-in e check-out por QR Code, na sua loja."],
  ["Custo à vista", "O valor das pessoas, a taxa e o total aparecem antes de publicar."],
  ["Lugar que reabre", "Alguém cancelou ou não confirmou a presença? A missão volta para a lista."],
  ["Várias lojas, uma conta", "Cada unidade pode ter o próprio gestor."],
];

export default function SiteUses() {
  const [section, seen] = useReveal("0px 0px -35% 0px");
  const [index, setIndex] = useState(0);
  const { days } = USES[index];

  return (
    <section ref={section} id="quando-usar" className={`${styles.section} ${seen ? "" : styles.wait}`}>
      <h2 className={styles.title}>Chame reforço no dia em que faz falta.</h2>

      <div className={styles.pick}>
      <div className={styles.month} aria-hidden="true">
        {["S", "T", "Q", "Q", "S", "S", "D"].map((d, i) => <span key={i} className={styles.weekday}>{d}</span>)}
        {Array.from({ length: WEEKS * 7 }, (_, i) => {
          const at = days.indexOf(i);
          return <span key={i} className={`${styles.cell} ${seen && at !== -1 ? styles.lit : ""}`} style={{ "--i": Math.max(at, 0) }}><span /></span>;
        })}
      </div>

      <ul className={styles.list}>
        {USES.map((u, i) => (
          <li key={u.id}>
            <button type="button" className={`${styles.use} ${i === index ? styles.active : ""}`} aria-pressed={i === index}
              onClick={() => setIndex(i)} onFocus={() => setIndex(i)} onPointerEnter={(e) => e.pointerType === "mouse" && setIndex(i)}>
              <span className={styles.name}>{u.name}</span>
              <span className={styles.about}>{u.text}</span>
            </button>
          </li>
        ))}
      </ul>
      </div>

      <dl className={styles.gains}>
        {GAINS.map(([name, text]) => <div key={name}><dt>{name}</dt><dd>{text}</dd></div>)}
      </dl>
    </section>
  );
}
