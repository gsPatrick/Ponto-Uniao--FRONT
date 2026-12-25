"use client";
/**
 * BrandStage: a pessoa leva o ponto até o U.
 *
 * Camadas:    onda de cor (0) · texto e marca (1)
 * Driver:     ponteiro; soltar perto do lugar completa, longe volta pela mola
 * Estados:    solto → unido
 * Mobile:     texto em cima, marca embaixo
 */
import { useRef, useState } from "react";
import Button from "@/components/atoms/Button/Button";
import styles from "./BrandStage.module.css";

const HOME = { x: -44, y: 14 };

export default function BrandStage() {
  const svg = useRef(null);
  const grab = useRef(null);
  const [pos, setPos] = useState(HOME);
  const [dragging, setDragging] = useState(false);
  const [joined, setJoined] = useState(false);

  const point = (e) => {
    const m = svg.current.getScreenCTM().inverse();
    return { x: e.clientX * m.a + m.e, y: e.clientY * m.d + m.f };
  };
  const join = () => { setPos({ x: 0, y: 0 }); setJoined(true); };
  const reset = () => { setJoined(false); setPos(HOME); };

  const down = (e) => {
    if (joined) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const p = point(e);
    grab.current = { dx: p.x - pos.x, dy: p.y - pos.y, last: pos };
    setDragging(true);
  };
  const move = (e) => {
    if (!grab.current) return;
    const p = point(e);
    const next = { x: p.x - grab.current.dx, y: p.y - grab.current.dy };
    grab.current.last = next;
    setPos(next);
  };
  const up = () => {
    if (!grab.current) return;
    const { x, y } = grab.current.last;
    grab.current = null;
    setDragging(false);
    if (Math.hypot(x, y) < 20) join();
    else setPos(HOME);
  };

  return (
    <section id="topo" className={`${styles.stage} ${joined ? styles.joined : ""} ${dragging ? styles.pulling : ""}`}>
      <div className={styles.wave} aria-hidden="true" />
      <div className={styles.copy}>
        <h1 className={styles.title} aria-live="polite">
          {joined ? "Ponto no lugar. União feita." : "Leve o ponto até o lugar dele."}
        </h1>
        <p className={styles.text}>
          O ponto é a pessoa. O U é o lugar que espera por ela. Juntos, viram alguém de braços erguidos.
        </p>
        <Button variant="secondary" onClick={joined ? reset : join}>{joined ? "Fazer de novo" : "Unir com um toque"}</Button>
      </div>
      <div className={styles.markBox}>
        <svg ref={svg} viewBox="0 0 64 64" className={styles.mark} aria-hidden="true">
          <path className={styles.cup} d="M14 24v10a18 18 0 0 0 36 0V24" />
          <circle className={styles.target} cx="32" cy="18" r="9" />
          <g className={styles.dot} data-dragging={dragging || undefined} style={{ transform: `translate(${pos.x}px, ${pos.y}px)` }}
            onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
            <circle className={styles.hit} cx="32" cy="18" r="15" />
            <circle className={styles.dotFill} cx="32" cy="18" r="9" />
          </g>
        </svg>
      </div>
    </section>
  );
}
