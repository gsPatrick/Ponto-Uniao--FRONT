"use client";
/**
 * Folha que sobe no celular e entra pelo lado no computador. Usa <dialog>:
 * foco preso, Esc, o voltar do Android e leitor de tela já vêm do navegador.
 * No celular, arrastar o topo para baixo também fecha.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import Icon from "@/components/atoms/Icon/Icon";
import styles from "./Sheet.module.css";

const OUT = 260;
const PULL = 96; // quanto arrastar para fechar

/** wide: folha larga, para ver uma imagem ao lado dos detalhes. children pode ser uma função: recebe `close` para fechar com a animação. */
export default function Sheet({ title, wide = false, onClose, children }) {
  const ref = useRef(null);
  const timer = useRef();
  const [closing, setClosing] = useState(false);
  const done = useRef(onClose);
  done.current = onClose;

  useEffect(() => {
    const el = ref.current;
    if (!el.open) el.showModal();
    return () => { clearTimeout(timer.current); el.close(); };
  }, []);

  const close = useCallback(() => {
    setClosing(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => done.current(), OUT);
  }, []);

  const from = useRef(null);
  const drag = {
    onTouchStart: (e) => { from.current = window.matchMedia("(max-width: 860px)").matches && ref.current.scrollTop <= 0 ? e.touches[0].clientY : null; },
    onTouchMove: (e) => {
      if (from.current === null) return;
      ref.current.style.transition = "none";
      ref.current.style.transform = `translateY(${Math.max(0, e.touches[0].clientY - from.current)}px)`;
    },
    onTouchEnd: (e) => {
      if (from.current === null) return;
      const far = e.changedTouches[0].clientY - from.current > PULL;
      from.current = null;
      if (far) return close(); // a saída continua de onde o dedo parou
      ref.current.style.transition = "transform 320ms var(--ease-saida)";
      ref.current.style.transform = "";
    },
  };

  return (
    <dialog ref={ref} className={`${styles.sheet} ${wide ? styles.wide : ""} ${closing ? styles.closing : ""}`} aria-label={title}
      onCancel={(e) => { e.preventDefault(); close(); }} onClick={(e) => e.target === ref.current && close()}>
      <div className={styles.body}>
        <div className={styles.top} {...drag}>
          <h2 className={styles.title}>{title}</h2>
          <button type="button" className={styles.close} aria-label="Fechar" onClick={close}><Icon name="close" size={24} /></button>
        </div>
        {typeof children === "function" ? children(close) : children}
      </div>
    </dialog>
  );
}
