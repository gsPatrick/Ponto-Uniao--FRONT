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
import { useLive } from "@/lib/regras-agora";
import { needsText } from "@/lib/siteRules";
import { SITE } from "@/lib/siteTexts";
import styles from "./SiteUses.module.css";

const { titulo, situacoes, ganhos } = SITE.quando;

const WEEKS = 4;
const all = (...days) => Array.from({ length: WEEKS }, (_, w) => days.map((d) => w * 7 + d)).flat();
/** Os dias que cada situação acende. */
const LIT = { pico: all(4, 5, 6), projeto: [15, 16, 17], imprevisto: [9], repete: all(1, 3) };
/** Quatro ficam dois a dois: em três colunas, sobraria um sozinho. */
const colsOf = (n) => (n === 4 ? 2 : Math.min(n, 3));

export default function SiteUses() {
  const [section, seen] = useReveal("0px 0px -35% 0px");
  const [index, setIndex] = useState(0);
  const now = situacoes[index], days = LIT[now.id];
  const needs = needsText(useLive()), gains = ganhos.map((g) => (g.regra ? { ...g, texto: needs } : g)).filter((g) => g.texto);

  return (
    <section ref={section} id="quando-usar" className={`${styles.section} ${seen ? "" : styles.wait}`}>
      <h2 className={styles.title}>{titulo}</h2>

      <div className={styles.pick}>
      <div className={styles.month} aria-hidden="true">
        {["S", "T", "Q", "Q", "S", "S", "D"].map((d, i) => <span key={i} className={styles.weekday}>{d}</span>)}
        {Array.from({ length: WEEKS * 7 }, (_, i) => {
          const at = days.indexOf(i);
          return <span key={i} className={`${styles.cell} ${seen && at !== -1 ? styles.lit : ""}`} style={{ "--i": Math.max(at, 0) }}><span /></span>;
        })}
      </div>

      <ul className={styles.list}>
        {situacoes.map((u, i) => (
          <li key={u.id}>
            <button type="button" className={`${styles.use} ${u === now ? styles.active : ""}`} aria-pressed={u === now}
              onClick={() => setIndex(i)} onFocus={() => setIndex(i)} onPointerEnter={(e) => e.pointerType === "mouse" && setIndex(i)}>
              <span className={styles.name}>{u.nome}</span>
              <span className={styles.about}>{u.texto}</span>
            </button>
          </li>
        ))}
      </ul>
      </div>

      <dl className={styles.gains} style={{ "--cols": colsOf(gains.length) }}>
        {gains.map((g) => <div key={g.nome}><dt>{g.nome}</dt><dd>{g.texto}</dd></div>)}
      </dl>
    </section>
  );
}
