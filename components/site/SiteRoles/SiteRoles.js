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
import { SITE } from "@/lib/siteTexts";
import { useLive } from "@/lib/regras-agora";
import { rolesNote } from "@/lib/siteRules";
import DRAWN, { GRID, NEUTRAL } from "./roles";
import styles from "./SiteRoles.module.css";

const { titulo } = SITE.funcoes;

/** As funções ligadas no painel, com o desenho daqui. A criada pela equipe entra no fim, com o U e o ponto. */
const rolesOf = (list) => {
  const at = (id) => { const i = DRAWN.findIndex((d) => d.id === id); return i < 0 ? DRAWN.length : i; };
  return list.filter((r) => !r.inactive).sort((a, b) => at(a.id) - at(b.id)).map((r) => ({ points: NEUTRAL.points, ...DRAWN[at(r.id)], id: r.id, name: r.name, ...(r.text && { text: r.text }) }));
};

const CENTER = [(GRID - 1) / 2, (GRID - 1) / 2];

export default function SiteRoles() {
  const [section, seen] = useReveal("0px 0px -35% 0px");
  const [index, setIndex] = useState(0);
  const rules = useLive(), nota = rolesNote(rules), roles = rolesOf(rules.ROLES), rows = Math.ceil((roles.length + (nota ? 1 : 0)) / 2), at = roles[index] ? index : 0;
  const role = roles[at];

  return (
    <section ref={section} id="funcoes" className={`${styles.section} ${seen ? "" : styles.wait}`}>
      <h2 className={styles.title}>{titulo}</h2>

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
        <ul className={styles.list} style={{ "--rows": rows, "--all": roles.length + (nota ? 1 : 0), "--at": at, "--col": Math.floor(at / rows), "--row": at % rows }}>
          <li className={styles.rider} aria-hidden="true"><span key={at} /></li>
          {roles.map((r, i) => (
            <li key={r.id}>
              <button type="button" className={`${styles.name} ${i === at ? styles.active : ""}`} aria-pressed={i === at}
                onClick={() => setIndex(i)} onFocus={() => setIndex(i)}
                onPointerEnter={(e) => e.pointerType === "mouse" && setIndex(i)}>
                <span>{r.name}</span>
              </button>
            </li>
          ))}
          {nota && <li className={styles.note}>{nota}</li>}
        </ul>
      </div>
    </section>
  );
}
