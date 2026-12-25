"use client";
import { useEffect, useRef, useState } from "react";
import useOnline from "@/hooks/useOnline";
import { buzz } from "@/lib/touch";
import Icon from "@/components/atoms/Icon/Icon";
import styles from "./SlideToReserve.module.css";

const HANDLE = 52;
const PAD = 6;
const ENOUGH = 0.9; // padrão do mercado: a partir daqui, soltar conclui; antes, volta ao começo

/**
 * Arrastar o ponto até o lugar dele. O gesto evita reserva por toque sem querer.
 * Passou de 90%, o ponto já encaixa e a barra diz que pode soltar; puxar de volta desiste.
 * Nunca para no meio: perder o gesto (sair da janela, outro toque) também volta ao começo.
 * onComplete pode devolver uma promessa: a barra espera, e com false o ponto volta ao começo.
 * net: só vale com internet; sem ela, a barra diz isso e não arrasta.
 * Teclado e leitor de tela: Enter no ponto completa a ação.
 */
export default function SlideToReserve({ label: name = "Arraste para reservar", doneLabel = "Reservada", onComplete, disabled: off = false, net = false }) {
  const track = useRef(null);
  const drag = useRef(null); // { id, start, armed }
  const [x, setX] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [armed, setArmed] = useState(false);
  const [done, setDone] = useState(false);
  const [waiting, setWaiting] = useState(false);
  const alive = useRef(true);
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);

  const away = !useOnline() && net && !done;
  const disabled = off || away;
  const label = away ? "Precisa de internet" : name;

  const max = () => track.current.offsetWidth - HANDLE - PAD * 2;
  const finish = async () => {
    if (done || waiting || disabled) return;
    setX(max());
    buzz();
    const answer = onComplete?.();
    if (answer?.then) {
      setWaiting(true);
      const ok = await answer;
      if (!alive.current) return;
      setWaiting(false);
      if (ok === false) return setX(0);
    }
    setDone(true);
  };

  const end = () => { drag.current = null; setDragging(false); setArmed(false); };
  const back = () => { if (!drag.current) return; end(); setX(0); };
  const down = (e) => {
    if (done || waiting || disabled || drag.current || e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { id: e.pointerId, start: e.clientX - x, armed: false };
    setDragging(true);
  };
  const move = (e) => {
    if (drag.current?.id !== e.pointerId) return;
    if (!e.buttons) return back(); // soltou fora da janela e o navegador não avisou
    const next = Math.min(Math.max(e.clientX - drag.current.start, 0), max());
    const enough = next >= max() * ENOUGH;
    if (enough && !drag.current.armed) buzz();
    drag.current.armed = enough;
    setArmed(enough);
    setX(enough ? max() : next);
  };
  const up = (e) => {
    if (drag.current?.id !== e.pointerId) return;
    if (!drag.current.armed) return back();
    end();
    finish();
  };
  useEffect(() => {
    if (!dragging) return;
    window.addEventListener("blur", back);
    return () => window.removeEventListener("blur", back);
  }, [dragging]);

  const held = (dragging && !armed) || undefined; // no encaixe, a mola volta a valer
  return (
    <div ref={track} className={`${styles.track} ${done ? styles.done : ""} ${disabled ? styles.disabled : ""}`}>
      <span className={styles.label} aria-hidden="true" style={{ opacity: done || waiting ? 0 : Math.max(0, 1 - x / 110) }}>{label}</span>
      <span className={styles.socket} aria-hidden="true" />
      <span className={styles.fill} style={{ width: x + HANDLE + PAD * 2 }} data-dragging={held} />
      <span className={`${styles.doneLabel} ${styles.free} ${armed ? styles.armed : ""}`} aria-hidden="true">Pode soltar</span>
      <span className={styles.doneLabel} aria-live="polite">{done ? doneLabel : waiting ? <span className={styles.late}>Só um instante</span> : ""}</span>
      <button type="button" className={styles.dot} aria-label={done ? doneLabel : `${label}, ou pressione Enter`} disabled={disabled}
        data-dragging={held} style={{ transform: `translateX(${x}px)` }}
        onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={back} onLostPointerCapture={back}
        onClick={(e) => { if (e.detail === 0) finish(); }}>
        <Icon name={done || armed ? "check" : "arrow"} size={22} />
      </button>
    </div>
  );
}
