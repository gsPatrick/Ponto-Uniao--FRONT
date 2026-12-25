"use client";
/**
 * Farewell: a saída da conta.
 *
 * 1. a cor nasce no lugar do clique e cobre a tela
 * 2. a foto da pessoa sai do menu, faz um arco e pousa no U
 * 3. o U recebe, acena, e a foto vira o ponto da marca
 * A tela de acesso começa exatamente deste último quadro.
 */
import { useEffect, useRef, useState } from "react";
import Avatar from "@/components/atoms/Avatar/Avatar";
import AuthPanel from "@/components/organisms/AuthPanel/AuthPanel";
import styles from "./Farewell.module.css";

const FLY = 760;
const LAND = 860;
const TURN = 1780;
const END = 2120;

export default function Farewell({ from, name, src, theme, onEnd }) {
  const root = useRef(null);
  const flyer = useRef(null);
  const [step, setStep] = useState("voo"); // voo → pouso → ponto
  const [at, setAt] = useState(null);
  const end = useRef(onEnd);
  end.current = onEnd;

  useEffect(() => {
    // O ponto da marca: centro (32, 18) e raio 9 em um desenho de 64.
    const b = root.current.querySelector("svg[viewBox='0 0 64 64'][data-marca]").getBoundingClientRect();
    const to = { x: b.left + b.width / 2, y: b.top + (b.height * 18) / 64, size: (b.width * 18) / 64 };
    setAt({ ...to, bottom: b.bottom });
    const k = from.size / to.size;
    const [dx, dy] = [from.x - to.x, from.y - to.y];
    const top = Math.min(dy, 0) - Math.max(120, b.height * 0.7);
    flyer.current.animate([
      { transform: `translate(${dx}px, ${dy}px) scale(${k})`, easing: "cubic-bezier(0.3, 0, 0.5, 1)" },
      { transform: `translate(${dx * 0.36}px, ${top}px) scale(${(k + 1) / 2})`, offset: 0.55, easing: "cubic-bezier(0.5, 0, 0.8, 0.5)" },
      { transform: "none" },
    ], { duration: FLY, delay: LAND - FLY, fill: "both" });
    const timers = [
      setTimeout(() => setStep("pouso"), LAND),
      setTimeout(() => setStep("ponto"), TURN),
      setTimeout(() => end.current(), END),
    ];
    return () => timers.forEach(clearTimeout);
  }, [from]);

  return (
    <div ref={root} className={`${styles.root} ${styles[step]}`} style={{ "--x": `${from.x}px`, "--y": `${from.y}px`, "--r": `${from.r}px` }}>
      <div className={styles.panel} aria-hidden="true"><AuthPanel bare view="cadastro" progress={0} joined failed={0} theme={theme} onTheme={() => {}} /></div>
      <span ref={flyer} className={styles.flyer} style={at ? { left: at.x, top: at.y, fontSize: at.size } : { visibility: "hidden" }}><Avatar name={name} src={src} /></span>
      <p className={styles.bye} role="status" style={at ? { top: at.bottom } : undefined}>{step !== "voo" && `Até logo, ${name.split(" ")[0]}.`}</p>
    </div>
  );
}
