"use client";
/**
 * PhotoCropper: escolhe qual parte da foto aparece no círculo.
 *
 * Dedo ou mouse arrasta; pinça, roda ou controle aproxima; dois toques
 * aproximam no ponto tocado; no teclado, setas movem e + e - aproximam.
 * Controlado: recebe a foto { src, w, h }, o corte e onChange(fn).
 */
import { useEffect, useRef, useState } from "react";
import Icon from "@/components/atoms/Icon/Icon";
import { MAX_ZOOM, fit, turn, zoomAt } from "@/lib/photo";
import styles from "./PhotoCropper.module.css";

const STEP = 0.04;
const TAP = 300;

/** A foto posicionada pelo corte. O tamanho do quadro é o do elemento pai. */
export function Cut({ photo, crop }) {
  const min = Math.min(photo.w, photo.h);
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img className={styles.photo} src={photo.src} alt="" draggable={false} style={{
      width: `${(photo.w / min) * 100}cqw`, height: `${(photo.h / min) * 100}cqw`,
      transform: `translate(-50%, -50%) translate(${crop.x * 100}cqw, ${crop.y * 100}cqw) rotate(${crop.r}deg) scale(${crop.z})`,
    }} />
  );
}

export default function PhotoCropper({ photo, crop, onChange }) {
  const stage = useRef(null);
  const frame = useRef(null);
  const points = useRef(new Map());
  const tap = useRef({ t: 0, moved: false });
  const [held, setHeld] = useState(false);

  /** Posição do ponteiro a partir do centro do quadro, em lados do quadro. */
  const at = (e) => {
    const b = frame.current.getBoundingClientRect();
    return { x: (e.clientX - b.left) / b.width - 0.5, y: (e.clientY - b.top) / b.height - 0.5 };
  };

  // A roda precisa de um ouvinte não passivo para não rolar a folha junto.
  useEffect(() => {
    const el = stage.current;
    const on = (e) => {
      e.preventDefault();
      const p = at(e);
      onChange((c) => zoomAt(photo, c, c.z * Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.002)), p.x, p.y));
    };
    el.addEventListener("wheel", on, { passive: false });
    return () => el.removeEventListener("wheel", on);
  }, [photo, onChange]);

  const down = (e) => {
    if (e.button) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    points.current.set(e.pointerId, at(e));
    if (points.current.size === 1) tap.current.moved = false; else tap.current.moved = true;
    setHeld(true);
  };
  const move = (e) => {
    const all = points.current;
    if (!all.has(e.pointerId)) return;
    const from = all.get(e.pointerId);
    const to = at(e);
    if (Math.hypot(to.x - from.x, to.y - from.y) > 0.01) tap.current.moved = true;
    const other = [...all].find(([id]) => id !== e.pointerId)?.[1];
    all.set(e.pointerId, to);
    if (!other) return onChange((c) => fit(photo, { ...c, x: c.x + to.x - from.x, y: c.y + to.y - from.y }));
    // Pinça: a distância aproxima e o meio dos dedos arrasta.
    const k = Math.hypot(to.x - other.x, to.y - other.y) / Math.max(0.01, Math.hypot(from.x - other.x, from.y - other.y));
    const mid = { x: (to.x + other.x) / 2, y: (to.y + other.y) / 2 };
    onChange((c) => zoomAt(photo, { ...c, x: c.x + (to.x - from.x) / 2, y: c.y + (to.y - from.y) / 2 }, c.z * k, mid.x, mid.y));
  };
  const up = (e) => {
    if (!points.current.delete(e.pointerId)) return;
    if (points.current.size) return;
    setHeld(false);
    if (tap.current.moved || e.type === "pointercancel") { tap.current.t = 0; return; }
    if (e.timeStamp - tap.current.t < TAP) {
      const p = at(e);
      onChange((c) => zoomAt(photo, c, c.z > 1.6 ? 1 : 2.2, p.x, p.y));
      tap.current.t = 0;
    } else tap.current.t = e.timeStamp;
  };
  const key = (e) => {
    const go = { ArrowLeft: [-STEP, 0], ArrowRight: [STEP, 0], ArrowUp: [0, -STEP], ArrowDown: [0, STEP] }[e.key];
    const zoom = { "+": 1.12, "=": 1.12, "-": 1 / 1.12 }[e.key];
    if (!go && !zoom) return;
    e.preventDefault();
    onChange((c) => (go ? fit(photo, { ...c, x: c.x + go[0], y: c.y + go[1] }) : zoomAt(photo, c, c.z * zoom)));
  };

  return (
    <div className={styles.root}>
      <div ref={stage} className={`${styles.stage} ${held ? styles.held : ""}`} tabIndex={0} role="group"
        aria-label="Posição da foto. Setas movem, mais e menos aproximam."
        onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onKeyDown={key}>
        <div ref={frame} className={styles.frame}><Cut photo={photo} crop={crop} /></div>
        <span className={styles.mask} aria-hidden="true"><i /><i /></span>
      </div>
      <div className={styles.tools}>
        <button type="button" aria-label="Afastar" disabled={crop.z <= 1} onClick={() => onChange((c) => zoomAt(photo, c, c.z / 1.25))}><Icon name="minus" /></button>
        <input type="range" min="1" max={MAX_ZOOM} step="0.01" value={crop.z} aria-label="Aproximação" aria-valuetext={`${Math.round(crop.z * 100)}%`}
          style={{ "--p": (crop.z - 1) / (MAX_ZOOM - 1) }} onChange={(e) => { const z = Number(e.target.value); onChange((c) => zoomAt(photo, c, z)); }} />
        <button type="button" aria-label="Aproximar" disabled={crop.z >= MAX_ZOOM} onClick={() => onChange((c) => zoomAt(photo, c, c.z * 1.25))}><Icon name="plus" /></button>
        <button type="button" aria-label="Girar" className={styles.turn} onClick={() => onChange((c) => turn(photo, c))}><Icon name="turn" size={22} /></button>
      </div>
    </div>
  );
}
