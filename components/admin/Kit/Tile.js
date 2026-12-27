"use client";
/**
 * O cartão, para o que tem figura: missão, turma, publicação. Use com <List tiles>.
 *   art       o desenho (<RoleArt />, <Art />) ou, em `face`, a foto da pessoa
 *   lines     [[ícone, texto, atrasado?]]
 *   foot      o que fica embaixo, à esquerda. state: [texto, "agora" | "alerta" | ""], a etiqueta à direita
 *   children  uma medida: <Seats /> ou <Level />
 */
import BrandMark from "@/components/atoms/BrandMark/BrandMark";
import Icon from "@/components/atoms/Icon/Icon";
import styles from "./Tile.module.css";

export default function Tile({ art, face, name, text, quote, lines = [], flags = [], foot, state, quiet, children, onOpen }) {
  return (
    <li>
      <button type="button" className={`${styles.tile} ${quiet ? styles.quiet : ""}`} onClick={onOpen}>
        {face ? <span className={styles.face}>{face}</span> : <span className={styles.art}>{art}</span>}
        <span className={styles.text}>
          <strong>{name}</strong>{text && <span>{text}</span>}
        </span>
        {quote && <span className={styles.quote}>{quote}</span>}
        {(lines.length > 0 || children) && <span className={styles.more}>{lines.map(([icon, t, late]) => <span key={t} className={late ? styles.late : ""}><Icon name={icon} size={18} /><span>{t}</span></span>)}{children}</span>}
        {flags.map((t) => <span key={t} className={styles.hot}><Icon name="bell" size={18} /><span>{t}</span></span>)}
        {(foot || state?.[0]) && <span className={styles.foot}>{foot && <span>{foot}</span>}{state?.[0] && <b className={styles[state[1]] || ""}>{state[0]}</b>}</span>}
      </button>
    </li>
  );
}
const MOST = 6; // com mais lugares, os U não cabem em uma linha e a medida vira barra
/** Cada U é um lugar; o ponto é quem o ocupa. Muitos lugares viram uma barra. */
export function Seats({ of, filled, text }) {
  if (of > MOST) return <Level at={filled} of={of} text={text} />;
  return <span className={styles.seats}><span aria-hidden="true">{Array.from({ length: of }, (_, i) => <BrandMark key={`${i}-${i < filled}`} state={i < filled ? "join" : "empty"} className={i < filled ? "" : styles.free} />)}</span><span>{text}</span></span>;
}
/** Quanto de um todo. alert: está acabando. */
export const Level = ({ at, of, text, alert }) => <span className={`${styles.level} ${alert ? styles.low : ""}`}><span className={styles.bar} aria-hidden="true"><i style={{ "--w": of > 0 ? Math.min(1, Math.max(0, at / of)) : 0 }} /></span><span>{text}</span></span>;
/** As etapas de um pedido; a de agora leva o ponto. at começa em 0. */
export const Steps = ({ names, at }) => <span className={styles.steps}><span aria-hidden="true">{names.map((n, i) => <i key={n} className={i < at ? styles.past : i === at ? styles.now : ""} />)}</span><span>{names[at]}</span></span>;
