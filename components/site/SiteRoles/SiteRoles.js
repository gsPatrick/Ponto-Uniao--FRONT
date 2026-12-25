"use client";
/**
 * SiteRoles: os mesmos 25 pontos formam o desenho de cada função.
 *
 * Driver:    passar o mouse, tocar ou focar um nome
 * Resposta:  o ponto da lista corre até o nome; o desenho se desfaz e refaz
 * Chegada:   os pontos saem do centro e montam o primeiro desenho
 * Mobile:    o desenho fica preso no alto enquanto a lista passa por baixo
 */
import { useState } from "react";
import useReveal from "@/hooks/useReveal";
import ROLES, { GRID } from "./roles";
import styles from "./SiteRoles.module.css";

/** Linhas por coluna. As 15 funções e o aviso fecham as duas colunas. */
const ROWS = 8;

const CENTER = [(GRID - 1) / 2, (GRID - 1) / 2];

export default function SiteRoles() {
  const [section, seen] = useReveal("0px 0px -35% 0px");
  const [index, setIndex] = useState(0);
  const role = ROLES[index];

  return (
    <section ref={section} id="funcoes" className={`${styles.section} ${seen ? "" : styles.wait}`}>
      <h2 className={styles.title}>Tem trabalho para o que você sabe fazer.</h2>

      <div className={styles.panel}>
        <svg viewBox="-0.6 -0.6 7.2 7.2" className={styles.art} aria-hidden="true">
          {role.points.map((p, i) => {
            const [x, y] = seen ? p : CENTER;
            return <circle key={i} className={styles.dot} r="0.42" style={{ transform: `translate(${x}px, ${y}px)`, "--i": i }} />;
          })}
        </svg>
        <p className={styles.text} aria-live="polite"><span key={role.id}>{role.text}</span></p>
      </div>

      <div className={styles.side}>
        <ul className={styles.list} style={{ "--rows": ROWS, "--all": ROLES.length + 1, "--at": index, "--col": Math.floor(index / ROWS), "--row": index % ROWS }}>
          <li className={styles.rider} aria-hidden="true"><span key={index} /></li>
          {ROLES.map((r, i) => (
            <li key={r.id}>
              <button type="button" className={`${styles.name} ${i === index ? styles.active : ""}`} aria-pressed={i === index}
                onClick={() => setIndex(i)} onFocus={() => setIndex(i)}
                onPointerEnter={(e) => e.pointerType === "mouse" && setIndex(i)}>
                <span>{r.name}</span>
              </button>
            </li>
          ))}
          <li className={styles.note}>Algumas pedem um treinamento antes da primeira missão.</li>
        </ul>
      </div>
    </section>
  );
}
